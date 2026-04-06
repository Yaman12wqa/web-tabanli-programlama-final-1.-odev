package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"time"
)

type Store struct {
	db *sql.DB
}

type Notification struct {
	ID         int             `json:"id"`
	EventType  string          `json:"eventType"`
	Payload    json.RawMessage `json:"payload"`
	Signature  string          `json:"signature"`
	ReceivedAt time.Time       `json:"receivedAt"`
}

type PopularEvent struct {
	EventID          int       `json:"eventId"`
	Title            string    `json:"title"`
	Date             time.Time `json:"date"`
	ParticipantCount int       `json:"participantCount"`
}

type CategoryAnalytics struct {
	Category          string `json:"category"`
	TotalEvents       int    `json:"totalEvents"`
	TotalParticipants int    `json:"totalParticipants"`
}

type WeeklyAnalytics struct {
	Day               time.Time `json:"day"`
	TotalParticipants int       `json:"totalParticipants"`
}

func New(db *sql.DB) *Store {
	return &Store{db: db}
}

func (s *Store) InsertNotification(
	ctx context.Context,
	eventType string,
	payload []byte,
	signature string,
) error {
	_, err := s.db.ExecContext(
		ctx,
		`INSERT INTO notifications (event_type, payload, signature) VALUES ($1, $2::jsonb, $3)`,
		eventType,
		string(payload),
		signature,
	)

	return err
}

func (s *Store) ListNotifications(ctx context.Context) ([]Notification, error) {
	rows, err := s.db.QueryContext(
		ctx,
		`SELECT id, event_type, payload, signature, received_at
		FROM notifications
		ORDER BY received_at DESC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	notifications := make([]Notification, 0)
	for rows.Next() {
		var notification Notification
		if err := rows.Scan(
			&notification.ID,
			&notification.EventType,
			&notification.Payload,
			&notification.Signature,
			&notification.ReceivedAt,
		); err != nil {
			return nil, err
		}

		notifications = append(notifications, notification)
	}

	return notifications, rows.Err()
}

func (s *Store) PopularEvents(ctx context.Context) ([]PopularEvent, error) {
	rows, err := s.db.QueryContext(
		ctx,
		`SELECT e.id, e.title, e.date, COUNT(ep.user_id) AS participant_count
		FROM events e
		LEFT JOIN event_participants ep ON ep.event_id = e.id
		GROUP BY e.id, e.title, e.date
		ORDER BY participant_count DESC, e.date DESC
		LIMIT 5`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	events := make([]PopularEvent, 0)
	for rows.Next() {
		var event PopularEvent
		if err := rows.Scan(
			&event.EventID,
			&event.Title,
			&event.Date,
			&event.ParticipantCount,
		); err != nil {
			return nil, err
		}

		events = append(events, event)
	}

	return events, rows.Err()
}

func (s *Store) Categories(ctx context.Context) ([]CategoryAnalytics, error) {
	rows, err := s.db.QueryContext(
		ctx,
		`SELECT e.category, COUNT(DISTINCT e.id) AS total_events, COUNT(ep.user_id) AS total_participants
		FROM events e
		LEFT JOIN event_participants ep ON ep.event_id = e.id
		GROUP BY e.category
		ORDER BY total_events DESC, e.category ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	categories := make([]CategoryAnalytics, 0)
	for rows.Next() {
		var category CategoryAnalytics
		if err := rows.Scan(
			&category.Category,
			&category.TotalEvents,
			&category.TotalParticipants,
		); err != nil {
			return nil, err
		}

		categories = append(categories, category)
	}

	return categories, rows.Err()
}

func (s *Store) Weekly(ctx context.Context) ([]WeeklyAnalytics, error) {
	rows, err := s.db.QueryContext(
		ctx,
		`SELECT day::date AS day,
		        COUNT(ep.user_id) AS total_participants
		FROM generate_series(
		  CURRENT_DATE - INTERVAL '6 day',
		  CURRENT_DATE,
		  INTERVAL '1 day'
		) AS day
		LEFT JOIN event_participants ep
		  ON DATE(ep.joined_at) = day::date
		GROUP BY day
		ORDER BY day ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	weeks := make([]WeeklyAnalytics, 0)
	for rows.Next() {
		var week WeeklyAnalytics
		if err := rows.Scan(
			&week.Day,
			&week.TotalParticipants,
		); err != nil {
			return nil, err
		}

		weeks = append(weeks, week)
	}

	return weeks, rows.Err()
}
