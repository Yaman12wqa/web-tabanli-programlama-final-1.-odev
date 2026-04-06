package config

import (
	"fmt"
	"os"
)

type Config struct {
	Port          string
	DatabaseURL   string
	APIKey        string
	WebhookSecret string
}

func Load() (Config, error) {
	cfg := Config{
		Port:          getenv("GO_SERVICE_PORT", "8080"),
		DatabaseURL:   os.Getenv("DATABASE_URL"),
		APIKey:        firstNonEmpty(os.Getenv("GO_API_KEY"), os.Getenv("API_KEY")),
		WebhookSecret: os.Getenv("WEBHOOK_SECRET"),
	}

	switch {
	case cfg.DatabaseURL == "":
		return Config{}, fmt.Errorf("DATABASE_URL is required")
	case cfg.APIKey == "":
		return Config{}, fmt.Errorf("GO_API_KEY is required")
	case cfg.WebhookSecret == "":
		return Config{}, fmt.Errorf("WEBHOOK_SECRET is required")
	default:
		return cfg, nil
	}
}

func getenv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}

	return fallback
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}

	return ""
}
