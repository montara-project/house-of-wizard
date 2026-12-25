package repositories

import "house-of-wizard/api/internal/models"

// CategoryRepository manages webinar categories.
type CategoryRepository struct {
	Crud[models.Category]
}

func newCategoryRepository(base BaseRepository) CategoryRepository {
	return CategoryRepository{newCrud(base, spec[models.Category]{
		table:  "categories",
		label:  "category",
		sort:   map[string]string{"name": "t.name"},
		search: []string{"t.name"},
		values: func(c models.Category) []column { return []column{{"name", c.Name}} },
	})}
}
