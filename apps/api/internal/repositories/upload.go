package repositories

import "house-of-wizard/api/internal/models"

// UploadRepository records the files kept in object storage.
type UploadRepository struct {
	Crud[models.Upload]
}

func newUploadRepository(base BaseRepository) UploadRepository {
	return UploadRepository{newCrud(base, spec[models.Upload]{
		table:  "uploads",
		label:  "upload",
		sort:   map[string]string{"filename": "t.filename", "size": "t.size"},
		search: []string{"t.filename"},
		values: func(u models.Upload) []column {
			return []column{{"key_file", u.KeyFile}, {"filename", u.Filename}, {"mimetype", u.Mimetype}, {"size", u.Size}}
		},
	})}
}
