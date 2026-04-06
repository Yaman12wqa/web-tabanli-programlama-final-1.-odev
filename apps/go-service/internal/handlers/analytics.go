package handlers

import (
	"net/http"

	"campusconnect/go-service/internal/problems"
	"campusconnect/go-service/internal/store"
)

type AnalyticsHandler struct {
	store *store.Store
}

func NewAnalyticsHandler(store *store.Store) *AnalyticsHandler {
	return &AnalyticsHandler{store: store}
}

func (h *AnalyticsHandler) Popular(w http.ResponseWriter, r *http.Request) {
	items, err := h.store.PopularEvents(r.Context())
	if err != nil {
		problems.InternalServerError(w, r)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"items": items,
	})
}

func (h *AnalyticsHandler) Categories(w http.ResponseWriter, r *http.Request) {
	items, err := h.store.Categories(r.Context())
	if err != nil {
		problems.InternalServerError(w, r)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"items": items,
	})
}

func (h *AnalyticsHandler) Weekly(w http.ResponseWriter, r *http.Request) {
	items, err := h.store.Weekly(r.Context())
	if err != nil {
		problems.InternalServerError(w, r)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"items": items,
	})
}
