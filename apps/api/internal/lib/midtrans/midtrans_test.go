package midtrans

import (
	"testing"
	"time"
)

func TestNotification(t *testing.T) {
	n := Notification{OrderID: "order-1", StatusCode: "200", GrossAmount: "150123.00", TransactionTime: "2026-01-02 08:00:00"}
	// printf 'order-1200150123.00server-key' | shasum -a 512
	n.SignatureKey = "c3c214fb178488337c0c92f0c0e45d88050f4b73a452e6d9ac05cb4447eba23d23050d19e544b93b29497501d96227ca9cc404328184457e01a59943d68a6d67"
	if !(Client{ServerKey: "server-key"}).Authentic(n) {
		t.Error("a signed notification was refused")
	}
	if (Client{ServerKey: "other-key"}).Authentic(n) || (Client{}).Authentic(n) {
		t.Error("a notification signed with another key was accepted")
	}

	if amount, err := n.Amount(); err != nil || amount != 150123 {
		t.Errorf("Amount() = %d, %v", amount, err)
	}
	if _, err := (Notification{GrossAmount: "10.50"}).Amount(); err == nil {
		t.Error("a fractional amount was accepted")
	}
	if got := n.Time().UTC(); !got.Equal(time.Date(2026, 1, 2, 1, 0, 0, 0, time.UTC)) {
		t.Errorf("Time() = %s", got)
	}
}

func TestStatus(t *testing.T) {
	for _, tt := range []struct{ status, fraud, want string }{
		{"settlement", "", "settlement"},
		{"capture", "accept", "settlement"},
		{"capture", "challenge", "pending"},
		{"pending", "", "pending"},
		{"deny", "", "failed"},
		{"expire", "", "failed"},
		{"cancel", "", "canceled"},
		{"refund", "", ""},
	} {
		got, ok := Notification{TransactionStatus: tt.status, FraudStatus: tt.fraud}.Status()
		if got != tt.want || ok != (tt.want != "") {
			t.Errorf("%s/%s = %q, %v; want %q", tt.status, tt.fraud, got, ok, tt.want)
		}
	}
}
