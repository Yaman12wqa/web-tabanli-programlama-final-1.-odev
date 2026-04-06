package handlers

import (
	"net/http"

	"campusconnect/go-service/internal/config"
	"campusconnect/go-service/internal/middleware"
	"campusconnect/go-service/internal/problems"
)

type Router struct {
	protected     func(http.Handler) http.Handler
	notifications *NotificationsHandler
	analytics     *AnalyticsHandler
}

func NewRouter(
	cfg config.Config,
	rateLimiter *middleware.RateLimiter,
	notifications *NotificationsHandler,
	analytics *AnalyticsHandler,
) http.Handler {
	protected := middleware.APIKey(cfg.APIKey)
	withRateLimit := rateLimiter.Middleware

	return &Router{
		protected: func(next http.Handler) http.Handler {
			return protected(withRateLimit(next))
		},
		notifications: notifications,
		analytics:     analytics,
	}
}

func (r *Router) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	switch req.URL.Path {
	case "/health":
		r.method(http.MethodGet, http.HandlerFunc(Health)).ServeHTTP(w, req)
	case "/webhooks/events", "/api/v1/webhooks/events":
		r.protected(r.method(http.MethodPost, http.HandlerFunc(r.notifications.HandleWebhook))).ServeHTTP(w, req)
	case "/notifications", "/api/v1/notifications":
		r.protected(r.method(http.MethodGet, http.HandlerFunc(r.notifications.ListNotifications))).ServeHTTP(w, req)
	case "/analytics/popular", "/api/v1/analytics/popular":
		r.protected(r.method(http.MethodGet, http.HandlerFunc(r.analytics.Popular))).ServeHTTP(w, req)
	case "/analytics/categories", "/api/v1/analytics/categories":
		r.protected(r.method(http.MethodGet, http.HandlerFunc(r.analytics.Categories))).ServeHTTP(w, req)
	case "/analytics/weekly", "/api/v1/analytics/weekly":
		r.protected(r.method(http.MethodGet, http.HandlerFunc(r.analytics.Weekly))).ServeHTTP(w, req)
	default:
		problems.NotFound(w, req)
	}
}

func (r *Router) method(expectedMethod string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		if req.Method != expectedMethod {
			w.Header().Set("Allow", expectedMethod)
			problems.MethodNotAllowed(w, req, expectedMethod)
			return
		}

		next.ServeHTTP(w, req)
	})
}
