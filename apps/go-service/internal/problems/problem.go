package problems

import (
	"encoding/json"
	"net/http"
)

type Problem struct {
	Type     string              `json:"type"`
	Title    string              `json:"title"`
	Status   int                 `json:"status"`
	Detail   string              `json:"detail"`
	Instance string              `json:"instance"`
	Errors   map[string][]string `json:"errors,omitempty"`
}

func Write(w http.ResponseWriter, problem Problem) {
	w.Header().Set("Content-Type", "application/problem+json")
	w.WriteHeader(problem.Status)
	_ = json.NewEncoder(w).Encode(problem)
}

func New(status int, instance, title, detail string) Problem {
	return Problem{
		Type:     "about:blank",
		Title:    title,
		Status:   status,
		Detail:   detail,
		Instance: instance,
	}
}

func Unauthorized(w http.ResponseWriter, r *http.Request, detail string) {
	Write(w, New(http.StatusUnauthorized, r.URL.Path, "Unauthorized", detail))
}

func TooManyRequests(w http.ResponseWriter, r *http.Request, detail string) {
	Write(w, New(http.StatusTooManyRequests, r.URL.Path, "Too Many Requests", detail))
}

func BadRequest(w http.ResponseWriter, r *http.Request, detail string) {
	Write(w, New(http.StatusBadRequest, r.URL.Path, "Bad Request", detail))
}

func NotFound(w http.ResponseWriter, r *http.Request) {
	Write(w, New(http.StatusNotFound, r.URL.Path, "Not Found", "The requested resource does not exist."))
}

func MethodNotAllowed(w http.ResponseWriter, r *http.Request, method string) {
	Write(w, New(http.StatusMethodNotAllowed, r.URL.Path, "Method Not Allowed", "Use HTTP method "+method+" for this endpoint."))
}

func InternalServerError(w http.ResponseWriter, r *http.Request) {
	Write(w, New(http.StatusInternalServerError, r.URL.Path, "Internal Server Error", "An unexpected server error occurred."))
}
