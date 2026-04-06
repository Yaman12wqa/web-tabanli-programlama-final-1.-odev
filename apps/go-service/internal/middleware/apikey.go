package middleware

import (
	"crypto/subtle"
	"net/http"

	"campusconnect/go-service/internal/problems"
)

func APIKey(expected string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			provided := r.Header.Get("X-API-Key")

			if subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) != 1 {
				problems.Unauthorized(w, r, "A valid X-API-Key header is required.")
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
