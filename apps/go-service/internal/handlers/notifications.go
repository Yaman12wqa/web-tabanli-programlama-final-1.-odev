package handlers

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"campusconnect/go-service/internal/problems"
	"campusconnect/go-service/internal/store"
)

type NotificationsHandler struct {
	store         *store.Store
	webhookSecret string
}

type webhookPayload struct {
	Event string `json:"event"`
	Data  struct {
		ID    int    `json:"id"`
		Title string `json:"title"`
		Date  string `json:"date"`
	} `json:"data"`
}

func NewNotificationsHandler(store *store.Store, webhookSecret string) *NotificationsHandler {
	return &NotificationsHandler{
		store:         store,
		webhookSecret: webhookSecret,
	}
}

func (h *NotificationsHandler) HandleWebhook(w http.ResponseWriter, r *http.Request) {
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<20))
	if err != nil {
		problems.BadRequest(w, r, "Request body could not be read.")
		return
	}

	signature := r.Header.Get("X-Webhook-Signature")
	if signature == "" {
		signature = r.Header.Get("X-Signature")
	}
	if !h.validSignature(body, signature) {
		problems.Unauthorized(w, r, "Invalid webhook signature.")
		return
	}

	var payload webhookPayload
	if err := json.Unmarshal(body, &payload); err != nil {
		problems.BadRequest(w, r, "Webhook payload must be valid JSON.")
		return
	}

	if payload.Event != "event.created" || payload.Data.ID == 0 || payload.Data.Title == "" {
		problems.BadRequest(w, r, "Webhook payload is missing required event data.")
		return
	}

	if _, err := time.Parse(time.RFC3339Nano, payload.Data.Date); err != nil {
		problems.BadRequest(w, r, "Webhook event date must be RFC3339 formatted.")
		return
	}

	if err := h.store.InsertNotification(r.Context(), payload.Event, body, signature); err != nil {
		problems.InternalServerError(w, r)
		return
	}

	log.Printf("received webhook event=%s id=%d title=%q date=%s", payload.Event, payload.Data.ID, payload.Data.Title, payload.Data.Date)

	writeJSON(w, http.StatusAccepted, map[string]string{
		"status": "accepted",
	})
}

func (h *NotificationsHandler) ListNotifications(w http.ResponseWriter, r *http.Request) {
	notifications, err := h.store.ListNotifications(r.Context())
	if err != nil {
		problems.InternalServerError(w, r)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"items": notifications,
	})
}

func (h *NotificationsHandler) validSignature(body []byte, signature string) bool {
	if signature == "" {
		return false
	}

	trimmedSignature := strings.TrimPrefix(signature, "sha256=")
	decodedSignature, err := hex.DecodeString(trimmedSignature)
	if err != nil {
		return false
	}

	mac := hmac.New(sha256.New, []byte(h.webhookSecret))
	mac.Write(body)
	expectedSignature := mac.Sum(nil)

	return hmac.Equal(expectedSignature, decodedSignature)
}
