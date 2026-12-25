// Package midtrans opens Snap payment pages and checks the notifications
// Midtrans sends about them. It uses two calls of the API, so no SDK.
package midtrans

import (
	"bytes"
	"context"
	"crypto/sha512"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"house-of-wizard/api/internal/lib/constant"
)

// Client talks to one Midtrans environment. SnapURL is its Snap origin, such
// as https://app.sandbox.midtrans.com.
type Client struct {
	ServerKey string
	SnapURL   string
}

// Enabled reports whether payments are configured.
func (c Client) Enabled() bool { return c.ServerKey != "" }

// timeout keeps a slow Midtrans within the API's own write timeout.
const timeout = 15 * time.Second

// Order is what the customer pays for.
type Order struct {
	ID string
	// Amount is in whole rupiah: Midtrans refuses fractions for IDR.
	Amount int64
	Name   string
	Email  string
	Phone  string
	// FinishURL is where Midtrans sends the customer back.
	FinishURL string
}

// Page is a hosted payment page.
type Page struct {
	Token string `json:"token"`
	URL   string `json:"redirect_url"`
}

// CreatePage opens a Snap payment page for an order.
func (c Client) CreatePage(ctx context.Context, o Order) (Page, error) {
	first, last, _ := strings.Cut(o.Name, " ")
	body, err := json.Marshal(map[string]any{
		"transaction_details": map[string]any{"order_id": o.ID, "gross_amount": o.Amount},
		"credit_card":         map[string]any{"secure": true},
		"customer_details":    map[string]any{"first_name": first, "last_name": last, "email": o.Email, "phone": o.Phone},
		"callbacks":           map[string]any{"finish": o.FinishURL},
	})
	if err != nil {
		return Page{}, err
	}

	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.SnapURL+"/snap/v1/transactions", bytes.NewReader(body))
	if err != nil {
		return Page{}, err
	}
	req.SetBasicAuth(c.ServerKey, "")
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return Page{}, err
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return Page{}, err
	}
	if resp.StatusCode != http.StatusCreated && resp.StatusCode != http.StatusOK {
		return Page{}, fmt.Errorf("midtrans answered %d: %s", resp.StatusCode, raw)
	}

	var page Page
	if err := json.Unmarshal(raw, &page); err != nil {
		return Page{}, err
	}
	if page.URL == "" {
		return Page{}, fmt.Errorf("midtrans answered without a redirect_url: %s", raw)
	}
	return page, nil
}

// Notification holds the fields used of an HTTP notification. Midtrans adds
// fields over time, so unknown ones are ignored.
type Notification struct {
	OrderID           string `json:"order_id"`
	StatusCode        string `json:"status_code"`
	GrossAmount       string `json:"gross_amount"`
	SignatureKey      string `json:"signature_key"`
	TransactionID     string `json:"transaction_id"`
	TransactionStatus string `json:"transaction_status"`
	TransactionTime   string `json:"transaction_time"`
	FraudStatus       string `json:"fraud_status"`
	PaymentType       string `json:"payment_type"`
}

// Authentic reports whether Midtrans signed the notification.
func (c Client) Authentic(n Notification) bool {
	sum := sha512.Sum512([]byte(n.OrderID + n.StatusCode + n.GrossAmount + c.ServerKey))
	return c.Enabled() && subtle.ConstantTimeCompare([]byte(hex.EncodeToString(sum[:])), []byte(n.SignatureKey)) == 1
}

// Status maps the notification onto a payment status of ours. ok is false for
// the ones that do not change a purchase, such as a refund.
func (n Notification) Status() (status string, ok bool) {
	switch n.TransactionStatus {
	case "settlement":
		return constant.PaymentSettlement, true
	case "capture":
		// A card payment held for review ("challenge") is not paid yet.
		if n.FraudStatus == "" || n.FraudStatus == "accept" {
			return constant.PaymentSettlement, true
		}
		return constant.PaymentPending, true
	case "pending":
		return constant.PaymentPending, true
	case "deny", "expire", "failure":
		return constant.PaymentFailed, true
	case "cancel":
		return constant.PaymentCanceled, true
	}
	return "", false
}

// Amount returns the charged rupiah. Midtrans writes it as "150123.00".
func (n Notification) Amount() (int64, error) {
	whole, fraction, _ := strings.Cut(n.GrossAmount, ".")
	if strings.Trim(fraction, "0") != "" {
		return 0, fmt.Errorf("gross_amount %q is not whole rupiah", n.GrossAmount)
	}
	return strconv.ParseInt(whole, 10, 64)
}

// wib is the zone of every Midtrans timestamp.
var wib = time.FixedZone("WIB", 7*60*60)

// Time returns when the payment happened, or now when it is unreadable.
func (n Notification) Time() time.Time {
	t, err := time.ParseInLocation(time.DateTime, n.TransactionTime, wib)
	if err != nil {
		return time.Now()
	}
	return t
}
