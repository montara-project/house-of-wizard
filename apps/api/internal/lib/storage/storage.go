// Package storage keeps uploaded files in an S3-compatible bucket.
package storage

import (
	"context"
	"io"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

// Options describes the bucket. Endpoint is only set for a service other than
// AWS, such as MinIO or Cloudflare R2.
type Options struct {
	Endpoint  string
	Region    string
	AccessKey string
	SecretKey string
	Bucket    string
}

// Client reads and writes one bucket.
type Client struct {
	bucket  string
	s3      *s3.Client
	presign *s3.PresignClient
}

// New returns a client, or nil when the credentials are not configured.
func New(o Options) *Client {
	if o.AccessKey == "" || o.SecretKey == "" || o.Bucket == "" {
		return nil
	}

	client := s3.New(s3.Options{
		Region:      o.Region,
		Credentials: credentials.NewStaticCredentialsProvider(o.AccessKey, o.SecretKey, ""),
	}, func(opts *s3.Options) {
		if o.Endpoint != "" {
			opts.BaseEndpoint = aws.String(o.Endpoint)
			opts.UsePathStyle = true
		}
	})
	return &Client{bucket: o.Bucket, s3: client, presign: s3.NewPresignClient(client)}
}

// Put stores an object, replacing one with the same key.
func (c *Client) Put(ctx context.Context, key, contentType string, size int64, body io.ReadSeeker) error {
	_, err := c.s3.PutObject(ctx, &s3.PutObjectInput{
		Bucket: &c.bucket, Key: &key, ContentType: &contentType, ContentLength: &size, Body: body,
	})
	return err
}

// Delete removes an object. A missing one is not an error.
func (c *Client) Delete(ctx context.Context, key string) error {
	_, err := c.s3.DeleteObject(ctx, &s3.DeleteObjectInput{Bucket: &c.bucket, Key: &key})
	return err
}

// urlTTL is how long a signed URL works.
const urlTTL = time.Hour

// URL signs a temporary download link. It makes no network call.
func (c *Client) URL(ctx context.Context, key string) (string, error) {
	req, err := c.presign.PresignGetObject(ctx, &s3.GetObjectInput{Bucket: &c.bucket, Key: &key}, s3.WithPresignExpires(urlTTL))
	if err != nil {
		return "", err
	}
	return req.URL, nil
}
