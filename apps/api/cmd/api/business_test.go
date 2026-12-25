package main

import (
	"bytes"
	"crypto/sha512"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
	"time"

	"house-of-wizard/api/internal/lib/constant"
)

const testServerKey = "test-server-key"

type callFunc func(method, path, token string, body any, headers ...string) (int, map[string]any)

type object = map[string]any

// fakeSnap stands in for Midtrans and keeps the orders it was sent. While
// broken is set it answers with an error.
type fakeSnap struct {
	*httptest.Server
	orders []object
	broken bool
}

func newFakeSnap(t *testing.T) *fakeSnap {
	snap := &fakeSnap{}
	snap.Server = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		key, _, _ := r.BasicAuth()
		if snap.broken || key != testServerKey || r.URL.Path != "/snap/v1/transactions" {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		var order object
		_ = json.NewDecoder(r.Body).Decode(&order)
		snap.orders = append(snap.orders, order)
		id := order["transaction_details"].(object)["order_id"].(string)
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(object{"token": "token-" + id, "redirect_url": "https://pay.example/" + id})
	}))
	t.Cleanup(snap.Close)
	return snap
}

// newFakeBucket stands in for S3 and keeps the bodies of stored objects.
func newFakeBucket(t *testing.T) (*httptest.Server, map[string]string) {
	objects := map[string]string{}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodPut:
			body, _ := io.ReadAll(r.Body)
			objects[r.URL.Path] = string(body)
		case http.MethodDelete:
			delete(objects, r.URL.Path)
			w.WriteHeader(http.StatusNoContent)
		}
	}))
	t.Cleanup(server.Close)
	return server, objects
}

// testBusiness walks through the product: an admin sets up a program, a user
// pays for it and attends.
func testBusiness(t *testing.T, db *sql.DB, call callFunc, signIn func(email, password string) object, snap *fakeSnap, adminToken, userToken, userID string) {
	// must sends a request, checks the status and returns the answer's data. It
	// changes address now and then, to stay under the per-address rate limit.
	requests := 0
	must := func(want int, method, path, token string, body any) any {
		t.Helper()
		requests++
		status, out := call(method, path, token, body, "X-Forwarded-For", fmt.Sprintf("198.51.100.%d", requests/100))
		if status != want {
			t.Fatalf("%s %s: %d %v, want %d", method, path, status, out, want)
		}
		return out["data"]
	}
	create := func(path string, body object) string {
		t.Helper()
		return must(http.StatusCreated, http.MethodPost, path, adminToken, body).(object)["id"].(string)
	}
	count := func(query string, args ...any) (n int) {
		t.Helper()
		if err := db.QueryRow(query, args...).Scan(&n); err != nil {
			t.Fatal(err)
		}
		return n
	}

	// Users: the profile is their own, the role and other people are not.
	me := must(http.StatusOK, http.MethodGet, "/v1/users/me", userToken, nil).(object)
	if me["id"] != userID || me["role"].(object)["name"] != "User" {
		t.Fatalf("me = %v", me)
	}
	me = must(http.StatusOK, http.MethodPut, "/v1/users/me", userToken, object{
		"fullname": "Plain Buyer", "phone": "+62 812 3456 789", "address": "Bandung", "role_id": constant.RoleSuperAdminID, "is_blocked": true,
	}).(object)
	if me["fullname"] != "Plain Buyer" || me["phone"] != "+62 812 3456 789" || me["role_id"] != constant.RoleUserID.String() || me["is_blocked"] != false {
		t.Fatalf("profile update = %v", me)
	}
	if n := count(`SELECT count(*) FROM authula.users WHERE id = $1 AND name = 'Plain Buyer'`, userID); n != 1 {
		t.Fatal("the new name did not reach Authula")
	}
	for _, path := range []string{
		"/v1/users", "/v1/users/" + userID, "/v1/roles", "/v1/uploads", "/v1/instructors", "/v1/webinars-attendances", "/v1/webinars-attendances-logs",
		"/v1/webinars-enrolls", "/v1/webinars-privates", "/v1/webinars-privates-batches", "/v1/webinars-privates-plans", "/v1/webinars-privates-members",
		"/v1/webinars-privates-members-invoices", "/v1/webinars-privates-attendances", "/v1/webinars-privates-enrolls", "/v1/analytics/overview",
	} {
		must(http.StatusForbidden, http.MethodGet, path, userToken, nil)
		must(http.StatusUnauthorized, http.MethodGet, path, "", nil)
		must(http.StatusOK, http.MethodGet, path, adminToken, nil)
	}
	must(http.StatusForbidden, http.MethodPut, "/v1/users/"+userID, userToken, object{"fullname": "x", "role_id": constant.RoleAdminID, "is_active": true, "is_blocked": false})
	if sessions := must(http.StatusOK, http.MethodGet, "/v1/sessions", userToken, nil).([]any); len(sessions) == 0 || sessions[0].(object)["token"] != nil {
		t.Fatalf("sessions = %v", sessions)
	}
	if providers := must(http.StatusOK, http.MethodGet, "/v1/account-providers", userToken, nil).([]any); len(providers) != 1 || providers[0].(object)["password"] != nil {
		t.Fatalf("account providers = %v", providers)
	}

	// An admin manages users, but only a super admin manages super admins.
	staff := object{"fullname": "Staff", "email": "Staff@Example.com", "password": "staff-password", "role_id": constant.RoleAdminID}
	staffID := create("/v1/users", staff)
	must(http.StatusConflict, http.MethodPost, "/v1/users", adminToken, staff)
	staffToken := signIn("staff@example.com", "staff-password")["access_token"].(string)
	superID := must(http.StatusOK, http.MethodGet, "/v1/users/me", adminToken, nil).(object)["id"].(string)
	must(http.StatusForbidden, http.MethodDelete, "/v1/users/"+superID, staffToken, nil)
	must(http.StatusForbidden, http.MethodPut, "/v1/users/"+userID, staffToken, object{"fullname": "x", "role_id": constant.RoleSuperAdminID, "is_active": true, "is_blocked": false})
	must(http.StatusBadRequest, http.MethodPut, "/v1/users/"+staffID, staffToken, object{"fullname": "Staff", "role_id": constant.RoleUserID, "is_active": true, "is_blocked": false})
	must(http.StatusConflict, http.MethodDelete, "/v1/roles/"+constant.RoleUserID.String(), adminToken, nil)

	// Blocking takes effect at once, for the open session and for a new one.
	must(http.StatusOK, http.MethodPut, "/v1/users/"+staffID, adminToken, object{"fullname": "Staff", "role_id": constant.RoleAdminID, "is_active": true, "is_blocked": true})
	must(http.StatusUnauthorized, http.MethodGet, "/v1/users/me", staffToken, nil)
	staffToken = signIn("staff@example.com", "staff-password")["access_token"].(string)
	must(http.StatusForbidden, http.MethodGet, "/v1/users/me", staffToken, nil)
	must(http.StatusOK, http.MethodPut, "/v1/users/"+staffID, adminToken, object{"fullname": "Staff", "role_id": constant.RoleAdminID, "is_active": true, "is_blocked": false})

	// An imported password hash signs in and can be changed, ending the sessions.
	if _, err := db.Exec(`UPDATE authula.accounts SET password = $2 WHERE user_id = $1`, staffID, legacyHash); err != nil {
		t.Fatal(err)
	}
	staffToken = signIn("staff@example.com", "legacy-password")["access_token"].(string)
	must(http.StatusBadRequest, http.MethodPut, "/v1/users/me/password", staffToken, object{"old_password": "wrong-password", "password": "brand-new-password"})
	must(http.StatusOK, http.MethodPut, "/v1/users/me/password", staffToken, object{"old_password": "legacy-password", "password": "brand-new-password"})
	must(http.StatusUnauthorized, http.MethodGet, "/v1/users/me", staffToken, nil)
	signIn("staff@example.com", "brand-new-password")

	// Public webinars.
	jakarta, err := time.LoadLocation(constant.AppTimezone)
	if err != nil {
		t.Fatal(err)
	}
	y, mo, d := time.Now().In(jakarta).Date()
	start := time.Date(y, mo, d, 0, 1, 0, 0, jakarta)
	end := start.Add(23 * time.Hour)
	webinar := object{
		"title": "Intro to Web3!", "speakers": "Merlin", "category_id": constant.CategoryBlockchainID,
		"start_date": start, "end_date": end, "is_active": true, "webinar_url": "https://meet.example/1",
	}
	must(http.StatusForbidden, http.MethodPost, "/v1/webinars", userToken, webinar)
	webinarID := create("/v1/webinars", webinar)
	second := must(http.StatusCreated, http.MethodPost, "/v1/webinars", adminToken, webinar).(object)
	if slug := second["slug"].(string); slug == "intro-to-web3" || !strings.HasPrefix(slug, "intro-to-web3-") {
		t.Fatalf("slug of the second webinar = %q", slug)
	}
	must(http.StatusOK, http.MethodDelete, "/v1/webinars/"+second["id"].(string), adminToken, nil)
	webinar["webinar_url"] = "javascript:alert(1)"
	must(http.StatusUnprocessableEntity, http.MethodPost, "/v1/webinars", adminToken, webinar)
	webinar["webinar_url"], webinar["end_date"] = nil, start.Add(-time.Hour)
	must(http.StatusBadRequest, http.MethodPost, "/v1/webinars", adminToken, webinar)

	if live := must(http.StatusOK, http.MethodGet, "/v1/webinars/live", "", nil).(object); live["id"] != webinarID || live["category"].(object)["name"] != "Blockchain" {
		t.Fatalf("live = %v", live)
	}
	if other := must(http.StatusOK, http.MethodGet, "/v1/webinars/live?chain_id=1", "", nil); other != nil {
		t.Fatalf("live on another chain = %v", other)
	}
	must(http.StatusOK, http.MethodGet, "/v1/webinars/me/intro-to-web3", "", nil)
	must(http.StatusNotFound, http.MethodGet, "/v1/webinars/me/nothing", "", nil)
	must(http.StatusBadRequest, http.MethodGet, "/v1/webinars?status=bogus", "", nil)

	// Attending counts once, writes the history once, and Sync adds nothing.
	attend := object{"webinar_id": webinarID, "fullname": "Plain Buyer", "metadata": object{"city": "Bandung"}, "user_id": superID}
	if row := must(http.StatusCreated, http.MethodPost, "/v1/webinars-attendances", userToken, attend).(object); row["user_id"] != userID {
		t.Fatalf("attendance belongs to %v", row["user_id"])
	}
	must(http.StatusConflict, http.MethodPost, "/v1/webinars-attendances", userToken, attend)
	if synced := must(http.StatusOK, http.MethodPost, "/v1/webinars-attendances-logs/sync", adminToken, nil).(object); synced["added"] != 0.0 {
		t.Fatalf("sync duplicated the log: %v", synced)
	}
	if logs := must(http.StatusOK, http.MethodGet, "/v1/webinars-attendances-logs/me", userToken, nil).([]any); len(logs) != 1 {
		t.Fatalf("logs = %v", logs)
	}
	if mine := must(http.StatusOK, http.MethodGet, "/v1/webinars-attendances/me/intro-to-web3", userToken, nil); mine == nil {
		t.Fatal("own attendance not found by slug")
	}
	list := must(http.StatusOK, http.MethodGet, "/v1/webinars?status=active&search=web3&sorted=title:asc", "", nil).([]any)
	if len(list) != 1 || list[0].(object)["total_participant"] != 1.0 {
		t.Fatalf("webinars = %v", list)
	}

	// The paid program.
	instructorID := create("/v1/instructors", object{"user_id": staffID, "status": "LECTURER", "bio": "Teaches", "is_active": true, "balance": 5000})
	if staffRole := must(http.StatusOK, http.MethodGet, "/v1/users/"+staffID, adminToken, nil).(object)["role_id"]; staffRole != constant.RoleAdminID.String() {
		t.Fatalf("an admin who teaches became %v", staffRole)
	}
	batchID := create("/v1/webinars-privates-batches", object{
		"instructor_id": instructorID, "name": "Batch 1", "batch": 1, "type": "EXPRESS", "start_date": start, "end_date": end, "duration": "4 weeks", "is_active": true,
	})
	if byBatch := must(http.StatusOK, http.MethodGet, "/v1/instructors?webinar_batch_id="+batchID, adminToken, nil).([]any); len(byBatch) != 1 {
		t.Fatalf("instructors of the batch = %v", byBatch)
	}
	active := must(http.StatusOK, http.MethodGet, "/v1/webinars-privates-batches/active", "", nil).(object)
	if raw, _ := json.Marshal(active); active["id"] != batchID || bytes.Contains(raw, []byte("staff@example.com")) || bytes.Contains(raw, []byte("balance")) {
		t.Fatalf("the public batch shows too much: %s", raw)
	}
	courseID := create("/v1/webinars-privates", object{
		"webinar_batch_id": batchID, "instructor_id": instructorID, "category_id": constant.CategoryBlockchainID,
		"title": "Week One", "start_date": start, "end_date": end, "recording_price": 50000, "is_active": true,
	})
	plan := object{
		"webinar_batch_id": batchID, "title": "Gold", "description": "Everything", "base_price": 200000, "selling_price": 150000,
		"features": []object{{"text": "Recordings"}}, "is_active": true,
	}
	planID := create("/v1/webinars-privates-plans", plan)
	plan["selling_price"] = 150000.5
	must(http.StatusUnprocessableEntity, http.MethodPost, "/v1/webinars-privates-plans", adminToken, plan)
	if plans := must(http.StatusOK, http.MethodGet, "/v1/webinars-privates-plans/active?webinar_batch_id="+batchID, "", nil).([]any); len(plans) != 1 {
		t.Fatalf("active plans = %v", plans)
	}

	// Nobody attends before paying.
	attendPrivate := object{"webinar_private_id": courseID}
	must(http.StatusForbidden, http.MethodPost, "/v1/webinars-privates-attendances", userToken, attendPrivate)
	if live := must(http.StatusOK, http.MethodGet, "/v1/webinars-privates/live", userToken, nil); live != nil {
		t.Fatalf("private session shown to a non-member: %v", live)
	}

	// Checkout: a provider outage fails the transaction, a repeat reuses it.
	checkout := object{"plan_ids": []string{planID, planID}}
	must(http.StatusUnauthorized, http.MethodPost, "/v1/transactions", "", checkout)
	must(http.StatusNotFound, http.MethodPost, "/v1/transactions", userToken, object{"plan_ids": []string{courseID}})
	snap.broken = true
	must(http.StatusBadGateway, http.MethodPost, "/v1/transactions", userToken, checkout)
	snap.broken = false
	first := must(http.StatusCreated, http.MethodPost, "/v1/transactions", userToken, checkout).(object)
	again := must(http.StatusOK, http.MethodPost, "/v1/transactions", userToken, checkout).(object)
	if first["transaction_id"] != again["transaction_id"] || first["payment_url"] != again["payment_url"] || len(snap.orders) != 1 {
		t.Fatalf("a second checkout opened another payment: %v, %v", first, again)
	}
	trxID := first["transaction_id"].(string)
	if finish := snap.orders[0]["callbacks"].(object)["finish"]; finish != "http://localhost:3000/payment/finish" {
		t.Fatalf("finish url = %v", finish)
	}
	trx := must(http.StatusOK, http.MethodGet, "/v1/transactions/"+trxID, userToken, nil).(object)
	total := int64(trx["total"].(float64))
	if total <= 150000 || total >= 151000 || trx["payment_status"] != "pending" || int64(snap.orders[0]["transaction_details"].(object)["gross_amount"].(float64)) != total {
		t.Fatalf("transaction = %v", trx)
	}
	strangerToken := signIn("staff@example.com", "brand-new-password")["access_token"].(string)
	if _, err := db.Exec(`UPDATE users SET role_id = $2 WHERE id = $1`, staffID, constant.RoleUserID); err != nil {
		t.Fatal(err)
	}
	must(http.StatusNotFound, http.MethodGet, "/v1/transactions/"+trxID, strangerToken, nil)
	if others := must(http.StatusOK, http.MethodGet, "/v1/transactions?user_id="+userID, strangerToken, nil).([]any); len(others) != 0 {
		t.Fatalf("transactions of someone else: %v", others)
	}

	// Notifications: signed, matching, in any order and any number of times.
	notify := func(want int, status, amount, key string) {
		t.Helper()
		sum := sha512.Sum512([]byte(trxID + "200" + amount + key))
		must(want, http.MethodPost, "/v1/payments/midtrans/notification", "", object{
			"order_id": trxID, "status_code": "200", "gross_amount": amount, "signature_key": hex.EncodeToString(sum[:]),
			"transaction_id": "mid-1", "transaction_status": status, "transaction_time": "2026-01-02 08:00:00", "payment_type": "bank_transfer", "fraud_status": "accept",
		})
	}
	amount := strconv.FormatInt(total, 10) + ".00"
	statusOf := func() any {
		t.Helper()
		return must(http.StatusOK, http.MethodGet, "/v1/transactions/"+trxID, userToken, nil).(object)["payment_status"]
	}
	notify(http.StatusForbidden, "settlement", amount, "wrong-key")
	notify(http.StatusBadRequest, "settlement", "1000.00", testServerKey)
	if s := statusOf(); s != "pending" {
		t.Fatalf("a refused notification changed the status to %v", s)
	}
	notify(http.StatusOK, "expire", amount, testServerKey)
	notify(http.StatusOK, "pending", amount, testServerKey)
	if s := statusOf(); s != "failed" {
		t.Fatalf("a late pending reopened the transaction: %v", s)
	}
	for range 2 {
		notify(http.StatusOK, "settlement", amount, testServerKey)
	}
	notify(http.StatusOK, "expire", amount, testServerKey)
	if s := statusOf(); s != "settlement" {
		t.Fatalf("status after payment = %v", s)
	}
	members, invoices := count(`SELECT count(*) FROM webinar_private_members WHERE user_id = $1`, userID), count(`SELECT count(*) FROM webinar_invoice_members WHERE user_id = $1`, userID)
	if members != 1 || invoices != 1 {
		t.Fatalf("%d members and %d invoices after a repeated notification, want one each", members, invoices)
	}
	must(http.StatusConflict, http.MethodPost, "/v1/transactions", userToken, checkout)
	if paid := must(http.StatusOK, http.MethodGet, "/v1/webinars-privates-plans/transaction/"+trxID, userToken, nil).(object); paid["id"] != planID {
		t.Fatalf("plan of the transaction = %v", paid)
	}

	// Paying opens the program.
	if live := must(http.StatusOK, http.MethodGet, "/v1/webinars-privates/live", userToken, nil).(object); live["id"] != courseID {
		t.Fatalf("private live = %v", live)
	}
	must(http.StatusCreated, http.MethodPost, "/v1/webinars-privates-attendances", userToken, attendPrivate)
	must(http.StatusConflict, http.MethodPost, "/v1/webinars-privates-attendances", userToken, attendPrivate)
	if mine := must(http.StatusOK, http.MethodGet, "/v1/webinars-privates-attendances/me", userToken, nil).([]any); len(mine) != 1 {
		t.Fatalf("private attendances = %v", mine)
	}
	must(http.StatusOK, http.MethodGet, "/v1/webinars-privates-attendances/me/week-one", userToken, nil)
	must(http.StatusForbidden, http.MethodGet, "/v1/webinars-privates-attendances/me/week-one", strangerToken, nil)
	if logs := must(http.StatusOK, http.MethodGet, "/v1/webinars-attendances-logs/me?type=PRIVATE", userToken, nil).([]any); len(logs) != 1 || logs[0].(object)["webinar"].(object)["instructor"] != "Staff" {
		t.Fatalf("private logs = %v", logs)
	}

	// Every admin list renders its relations.
	for _, path := range []string{"webinars-privates", "webinars-privates-batches", "webinars-privates-plans", "webinars-privates-members", "webinars-privates-attendances", "webinars-privates-members-invoices", "transactions", "webinars-attendances", "instructors"} {
		rows := must(http.StatusOK, http.MethodGet, "/v1/"+path+"?limit=5&sorted=created_at:asc", adminToken, nil).([]any)
		if len(rows) == 0 {
			t.Fatalf("%s is empty", path)
		}
		must(http.StatusOK, http.MethodGet, "/v1/"+path+"/"+rows[0].(object)["id"].(string), adminToken, nil)
	}
	overview := must(http.StatusOK, http.MethodGet, "/v1/analytics/overview", adminToken, nil).(object)
	if overview["transaction_total"] != 2.0 || overview["mini_course_total"] != 1.0 || overview["mini_courses"].([]any)[0].(object)["attendance_count"] != 1.0 {
		t.Fatalf("overview = %v", overview)
	}

	// A referenced row cannot be removed for good, and bad references are the client's error.
	must(http.StatusConflict, http.MethodDelete, "/v1/webinars-privates-batches/"+batchID+"/force", adminToken, nil)
	must(http.StatusConflict, http.MethodDelete, "/v1/users/"+userID+"/force", adminToken, nil)
	must(http.StatusBadRequest, http.MethodPost, "/v1/webinars-enrolls", adminToken, object{"user_id": userID, "webinar_id": userID})
	enrollID := create("/v1/webinars-enrolls", object{"user_id": userID, "webinar_id": webinarID, "expired_at": nil})
	must(http.StatusOK, http.MethodDelete, "/v1/webinars-enrolls/"+enrollID, adminToken, nil)
	must(http.StatusNotFound, http.MethodGet, "/v1/webinars-enrolls/"+enrollID, adminToken, nil)
	must(http.StatusOK, http.MethodPut, "/v1/webinars-enrolls/"+enrollID+"/restore", adminToken, nil)
	must(http.StatusOK, http.MethodDelete, "/v1/webinars-enrolls/"+enrollID+"/force", adminToken, nil)

	// Deleting a user closes the account.
	must(http.StatusOK, http.MethodDelete, "/v1/users/"+staffID, adminToken, nil)
	must(http.StatusUnauthorized, http.MethodGet, "/v1/users/me", strangerToken, nil)
}

// uploadForm builds a multipart body holding one file.
func uploadForm(name, content string) (body *bytes.Buffer, contentType string) {
	body = &bytes.Buffer{}
	form := multipart.NewWriter(body)
	part, _ := form.CreateFormFile("file", name)
	_, _ = part.Write([]byte(content))
	_ = form.WriteField("directory", "../Avatars")
	_ = form.Close()
	return body, form.FormDataContentType()
}
