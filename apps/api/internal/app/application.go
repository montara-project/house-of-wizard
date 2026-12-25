package app

import (
	"database/sql"
	"log/slog"

	authula "github.com/Authula/authula"

	"house-of-wizard/api/internal/config"
	"house-of-wizard/api/internal/repositories"
)

type Application struct {
	Config       config.Config
	Logger       *slog.Logger
	DB           *sql.DB
	Repositories repositories.Repositories
	Auth         *authula.Auth
}
