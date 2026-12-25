package models

type Upload struct {
	Base
	SoftDelete
	KeyFile  string `db:"key_file" json:"key_file"`
	Filename string `db:"filename" json:"filename"`
	Mimetype string `db:"mimetype" json:"mimetype"`
	Size     int64  `db:"size" json:"size"`
	// SignedURL is signed when the row is served and expires; it is not stored.
	SignedURL string `db:"-" json:"signed_url,omitempty"`
}
