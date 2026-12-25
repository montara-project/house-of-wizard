package handlers

import (
	"context"
	"io"
	"net/http"
	"path"
	"strings"

	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/storage"
	"house-of-wizard/api/internal/models"
	"house-of-wizard/api/internal/repositories"
)

// uploadHandler stores files in the bucket and their description in the
// database. Without storage credentials files is nil and it answers 503.
type uploadHandler struct {
	crud[models.Upload, dtos.CategoryBody]
	files *storage.Client
}

func newUploadHandler(app *app.Application) *uploadHandler {
	cfg := app.Config.Storage
	files := storage.New(storage.Options{
		Endpoint: cfg.Endpoint, Region: cfg.Region, AccessKey: cfg.AccessKey, SecretKey: cfg.SecretKey, Bucket: cfg.Bucket,
	})
	if files == nil {
		app.Logger.Warn("uploads disabled: storage credentials are not set")
	}
	return &uploadHandler{files: files, crud: crud[models.Upload, dtos.CategoryBody]{
		name: "upload",
		repo: signedUploads{UploadRepository: &app.Repositories.Upload, files: files},
	}}
}

// signedUploads adds a download link to every upload it reads. Links expire,
// so they are signed on the way out instead of being stored.
type signedUploads struct {
	*repositories.UploadRepository
	files *storage.Client
}

func (r signedUploads) sign(ctx context.Context, u *models.Upload) (err error) {
	if r.files == nil {
		return nil
	}
	u.SignedURL, err = r.files.URL(ctx, u.KeyFile)
	return err
}

func (r signedUploads) List(ctx context.Context, p repositories.ListParams) ([]models.Upload, error) {
	rows, err := r.UploadRepository.List(ctx, p)
	for i := range rows {
		if err := r.sign(ctx, &rows[i]); err != nil {
			return nil, err
		}
	}
	return rows, err
}

func (r signedUploads) Get(ctx context.Context, id uuid.UUID) (models.Upload, error) {
	u, err := r.UploadRepository.Get(ctx, id)
	if err != nil {
		return u, err
	}
	return u, r.sign(ctx, &u)
}

// sniffLen is how much of a file http.DetectContentType looks at.
const sniffLen = 512

// Create takes a multipart form with the file and an optional directory. The
// object key is the server's choice, so an upload never replaces another one.
func (h *uploadHandler) Create(c fiber.Ctx) error {
	if h.files == nil {
		return apperr.New(apperr.KindUnavailable, "uploads are not configured")
	}
	header, err := c.FormFile("file")
	if err != nil {
		return apperr.New(apperr.KindBadRequest, "a file is required")
	}
	file, err := header.Open()
	if err != nil {
		return err
	}
	defer file.Close()

	// The type comes from the content: the client's claim could make a browser
	// run an "image" as a page.
	head := make([]byte, sniffLen)
	n, err := io.ReadFull(file, head)
	if err != nil && err != io.ErrUnexpectedEOF {
		return apperr.New(apperr.KindBadRequest, "the file is empty")
	}
	if _, err := file.Seek(0, io.SeekStart); err != nil {
		return err
	}

	upload := models.Upload{Filename: header.Filename, Mimetype: http.DetectContentType(head[:n]), Size: header.Size}
	if upload.ID, err = uuid.NewV7(); err != nil {
		return err
	}
	directory := lib.Slugify(c.FormValue("directory"), 50)
	if directory == "" {
		directory = "uploads"
	}
	extension := lib.Slugify(path.Ext(header.Filename), 10)
	upload.KeyFile = strings.TrimSuffix(directory+"/"+upload.ID.String()+"."+extension, ".")

	ctx := c.Context()
	if err := h.files.Put(ctx, upload.KeyFile, upload.Mimetype, upload.Size, file); err != nil {
		return err
	}
	if err := h.repo.Insert(ctx, upload); err != nil {
		_ = h.files.Delete(ctx, upload.KeyFile)
		return err
	}
	if upload, err = h.repo.Get(ctx, upload.ID); err != nil {
		return err
	}
	return dtos.Created(c, upload, "file uploaded")
}

// DeletePermanently removes the row and then the object, so a failure in
// between leaves an unused object rather than a row without a file. Only a
// live upload is found, so a trashed one has to be restored first.
func (h *uploadHandler) DeletePermanently(c fiber.Ctx) error {
	if h.files == nil {
		return apperr.New(apperr.KindUnavailable, "uploads are not configured")
	}
	id, err := pathID(c, h.name)
	if err != nil {
		return err
	}
	upload, err := h.repo.Get(c.Context(), id)
	if err != nil {
		return err
	}
	if err := h.repo.ForceDelete(c.Context(), id); err != nil {
		return err
	}
	if err := h.files.Delete(c.Context(), upload.KeyFile); err != nil {
		return err
	}
	return dtos.Message(c, fiber.StatusOK, "upload permanently deleted")
}
