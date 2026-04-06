package middleware

import (
	"math"
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"campusconnect/go-service/internal/problems"
)

type visitor struct {
	Tokens     float64
	LastRefill time.Time
}

type RateLimiter struct {
	mu           sync.Mutex
	capacity     float64
	refillWindow time.Duration
	refillRate   float64
	clients      map[string]*visitor
}

func NewRateLimiter(limit int, window time.Duration) *RateLimiter {
	limiter := &RateLimiter{
		capacity:     float64(limit),
		refillWindow: window,
		refillRate:   float64(limit) / window.Seconds(),
		clients:      make(map[string]*visitor),
	}

	go limiter.cleanupLoop()

	return limiter
}

func (r *RateLimiter) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		clientIP := clientIP(req)
		now := time.Now()

		r.mu.Lock()
		current, ok := r.clients[clientIP]
		if !ok {
			current = &visitor{
				Tokens:     r.capacity,
				LastRefill: now,
			}
			r.clients[clientIP] = current
		}

		elapsed := now.Sub(current.LastRefill).Seconds()
		current.Tokens = math.Min(r.capacity, current.Tokens+(elapsed*r.refillRate))
		current.LastRefill = now

		if current.Tokens < 1 {
			retryAfterSeconds := int(math.Ceil((1 - current.Tokens) / r.refillRate))
			r.mu.Unlock()
			w.Header().Set("Retry-After", strconv.Itoa(retryAfterSeconds))
			problems.TooManyRequests(w, req, "Rate limit exceeded. Try again in a minute.")
			return
		}

		current.Tokens--
		r.mu.Unlock()

		next.ServeHTTP(w, req)
	})
}

func (r *RateLimiter) cleanupLoop() {
	ticker := time.NewTicker(r.refillWindow)
	defer ticker.Stop()

	for range ticker.C {
		now := time.Now()

		r.mu.Lock()
		for ip, current := range r.clients {
			if now.Sub(current.LastRefill) > 2*r.refillWindow {
				delete(r.clients, ip)
			}
		}
		r.mu.Unlock()
	}
}

func clientIP(r *http.Request) string {
	if forwardedFor := r.Header.Get("X-Forwarded-For"); forwardedFor != "" {
		parts := strings.Split(forwardedFor, ",")
		return strings.TrimSpace(parts[0])
	}

	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}

	return host
}
