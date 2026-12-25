package repositories

import (
	"context"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/models"
)

// RoleRepository manages user roles.
type RoleRepository struct {
	Crud[models.Role]
}

func newRoleRepository(base BaseRepository) RoleRepository {
	return RoleRepository{newCrud(base, spec[models.Role]{
		table:  "roles",
		label:  "role",
		sort:   map[string]string{"name": "t.name"},
		search: []string{"t.name"},
		values: func(r models.Role) []column { return []column{{"name", r.Name}} },
	})}
}

// Delete trashes a role nobody has; a user's role must stay readable.
func (r *RoleRepository) Delete(ctx context.Context, id uuid.UUID) error {
	var used bool
	if err := r.queryRowContext(ctx, `SELECT EXISTS (SELECT 1 FROM users WHERE role_id = $1)`, id).Scan(&used); err != nil {
		return err
	}
	if used {
		return apperr.New(apperr.KindConflict, "role is still assigned to users")
	}
	return r.Crud.Delete(ctx, id)
}
