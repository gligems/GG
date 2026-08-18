#!/usr/bin/env python3
"""
GLI Gems Backend API Test Suite
Tests all critical high-priority endpoints against localhost:3000
"""

import requests
import json
import sys
from typing import Dict, Any

# Test configuration
BASE_URL = "http://localhost:3000"
import os
ADMIN_TOKEN = os.environ.get("ADMIN_TOKEN", "")  # Set from your local .env SUPABASE_SECRET_KEY when running the suite

def print_test(num: int, name: str):
    """Print test header"""
    print(f"\n{'='*80}")
    print(f"TEST {num}: {name}")
    print('='*80)

def print_result(status: str, message: str, details: Any = None):
    """Print test result"""
    symbol = "✅ PASS" if status == "PASS" else "❌ FAIL"
    print(f"{symbol}: {message}")
    if details:
        print(f"Details: {json.dumps(details, indent=2)}")

def test_1_health_check():
    """Test 1: GET /api/health"""
    print_test(1, "Health Check")
    try:
        response = requests.get(f"{BASE_URL}/api/health", timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        data = response.json()
        print(f"Response: {json.dumps(data, indent=2)}")
        
        # Check required fields
        if not data.get('ok'):
            print_result("FAIL", "ok field is not true", data)
            return False
        
        supabase = data.get('supabase', {})
        if not supabase.get('configured'):
            print_result("FAIL", "supabase.configured is not true", data)
            return False
        
        if not supabase.get('schemaApplied'):
            print_result("FAIL", "supabase.schemaApplied is not true", data)
            return False
        
        product_count = supabase.get('productCount', 0)
        if product_count < 4:
            print_result("FAIL", f"supabase.productCount is {product_count}, expected >= 4", data)
            return False
        
        print_result("PASS", f"Health check passed with {product_count} products")
        return True
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False

def test_2_products_list():
    """Test 2: GET /api/products"""
    print_test(2, "Products List")
    try:
        response = requests.get(f"{BASE_URL}/api/products", timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False, None
        
        data = response.json()
        
        # Check mode
        if data.get('mode') != 'supabase':
            print_result("FAIL", f"Expected mode='supabase', got '{data.get('mode')}'", data)
            return False, None
        
        # Check products array
        products = data.get('data', [])
        if len(products) < 4:
            print_result("FAIL", f"Expected at least 4 products, got {len(products)}", data)
            return False, None
        
        # Check each product has images
        for i, product in enumerate(products):
            images = product.get('images', [])
            if not images or len(images) == 0:
                print_result("FAIL", f"Product {i} (id={product.get('id')}) has empty images array", product)
                return False, None
        
        print_result("PASS", f"Products list passed with {len(products)} products, all with images")
        print(f"Sample product IDs: {[p.get('id') for p in products[:3]]}")
        return True, products[0].get('id')  # Return first product ID for next test
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False, None

def test_3_live_offline_toggle(product_id: str):
    """Test 3: Live/Offline toggle (product publish flag)"""
    print_test(3, "Live/Offline Toggle")
    
    if not product_id:
        print_result("FAIL", "No product ID provided from previous test")
        return False
    
    print(f"Using product ID: {product_id}")
    headers = {"x-admin-token": ADMIN_TOKEN, "Content-Type": "application/json"}
    
    try:
        # Step 1: Set published=false
        print("\nStep 1: Setting published=false...")
        response = requests.put(
            f"{BASE_URL}/api/admin/products?id={product_id}",
            headers=headers,
            json={"published": False},
            timeout=10
        )
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        # Step 2: Verify product is NOT in /api/products
        print("\nStep 2: Verifying product is NOT in /api/products...")
        response = requests.get(f"{BASE_URL}/api/products", timeout=10)
        products = response.json().get('data', [])
        product_ids = [p.get('id') for p in products]
        
        if product_id in product_ids:
            print_result("FAIL", f"Product {product_id} still appears in /api/products after setting published=false")
            return False
        
        print(f"✓ Product {product_id} correctly hidden from public list")
        
        # Step 3: Set published=true
        print("\nStep 3: Setting published=true...")
        response = requests.put(
            f"{BASE_URL}/api/admin/products?id={product_id}",
            headers=headers,
            json={"published": True},
            timeout=10
        )
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        # Step 4: Verify product IS in /api/products
        print("\nStep 4: Verifying product IS in /api/products...")
        response = requests.get(f"{BASE_URL}/api/products", timeout=10)
        products = response.json().get('data', [])
        product_ids = [p.get('id') for p in products]
        
        if product_id not in product_ids:
            print_result("FAIL", f"Product {product_id} does NOT appear in /api/products after setting published=true")
            return False
        
        print(f"✓ Product {product_id} correctly visible in public list")
        print_result("PASS", f"Live/Offline toggle working correctly for product {product_id}")
        return True
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False

def test_4_admin_orders_persistence():
    """Test 4: Admin orders persistence"""
    print_test(4, "Admin Orders Persistence")
    headers = {"x-admin-token": ADMIN_TOKEN, "Content-Type": "application/json"}
    
    try:
        # Step a: Create an order
        print("\nStep a: Creating order...")
        order_payload = {
            "subtotal": 1000,
            "total": 1000,
            "shipping_address": {"full_name": "QA Bot"}
        }
        response = requests.post(f"{BASE_URL}/api/orders", json=order_payload, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code not in [200, 201]:
            print_result("FAIL", f"Expected 200/201, got {response.status_code}", response.text[:500])
            return False
        
        order_data = response.json()
        order_id = order_data.get('id')
        print(f"Created order ID: {order_id}")
        
        if not order_id:
            print_result("FAIL", "No order ID returned", order_data)
            return False
        
        # Step b: GET /api/admin/orders and verify order appears
        print("\nStep b: Fetching admin orders...")
        response = requests.get(f"{BASE_URL}/api/admin/orders", headers=headers, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        orders = response.json().get('data', [])
        order_ids = [o.get('id') for o in orders]
        
        if order_id not in order_ids:
            print_result("FAIL", f"Order {order_id} not found in admin orders list")
            return False
        
        print(f"✓ Order {order_id} found in admin orders list")
        
        # Step c: Update order status and payment_status
        print("\nStep c: Updating order status and payment_status...")
        update_payload = {
            "status": "confirmed",
            "payment_status": "paid"
        }
        response = requests.put(
            f"{BASE_URL}/api/admin/orders?id={order_id}",
            headers=headers,
            json=update_payload,
            timeout=10
        )
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        updated_order = response.json().get('order', {})
        if updated_order.get('status') != 'confirmed':
            print_result("FAIL", f"Expected status='confirmed', got '{updated_order.get('status')}'", updated_order)
            return False
        
        if updated_order.get('payment_status') != 'paid':
            print_result("FAIL", f"Expected payment_status='paid', got '{updated_order.get('payment_status')}'", updated_order)
            return False
        
        print(f"✓ Order updated: status={updated_order.get('status')}, payment_status={updated_order.get('payment_status')}")
        
        # Step d: Re-fetch orders and confirm persistence
        print("\nStep d: Re-fetching orders to confirm persistence...")
        response = requests.get(f"{BASE_URL}/api/admin/orders", headers=headers, timeout=10)
        orders = response.json().get('data', [])
        
        found_order = None
        for order in orders:
            if order.get('id') == order_id:
                found_order = order
                break
        
        if not found_order:
            print_result("FAIL", f"Order {order_id} not found after update")
            return False
        
        if found_order.get('status') != 'confirmed':
            print_result("FAIL", f"Status not persisted: expected 'confirmed', got '{found_order.get('status')}'")
            return False
        
        if found_order.get('payment_status') != 'paid':
            print_result("FAIL", f"Payment status not persisted: expected 'paid', got '{found_order.get('payment_status')}'")
            return False
        
        print(f"✓ Changes persisted correctly")
        
        # Step e: Test invalid status validation
        print("\nStep e: Testing invalid status validation...")
        response = requests.put(
            f"{BASE_URL}/api/admin/orders?id={order_id}",
            headers=headers,
            json={"status": "bogus_value"},
            timeout=10
        )
        print(f"Status: {response.status_code}")
        
        if response.status_code != 400:
            print_result("FAIL", f"Expected 400 for invalid status, got {response.status_code}", response.text[:500])
            return False
        
        print(f"✓ Invalid status correctly rejected with 400")
        print_result("PASS", f"Admin orders persistence working correctly (order {order_id})")
        return True
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False

def test_5_cms_pages():
    """Test 5: CMS pages"""
    print_test(5, "CMS Pages")
    
    # First, seed CMS pages
    print("Seeding CMS pages...")
    headers = {"x-admin-token": ADMIN_TOKEN}
    try:
        response = requests.post(f"{BASE_URL}/api/admin/seed-cms", headers=headers, timeout=10)
        print(f"Seed status: {response.status_code}")
        if response.status_code == 200:
            print(f"Seed result: {response.json()}")
    except Exception as e:
        print(f"Warning: Could not seed CMS pages: {e}")
    
    # Test valid pages
    valid_pages = [
        'privacy-policy',
        'no-refund-policy',
        'returns-exchange',
        'shipping-policy',
        'terms-conditions',
        'faq',
        'about',
        'authenticity'
    ]
    
    all_passed = True
    
    for slug in valid_pages:
        try:
            url = f"{BASE_URL}/page/{slug}"
            response = requests.get(url, timeout=10)
            
            if response.status_code == 200:
                print(f"✓ /page/{slug} → 200")
            else:
                print(f"✗ /page/{slug} → {response.status_code} (expected 200)")
                all_passed = False
                
        except Exception as e:
            print(f"✗ /page/{slug} → Exception: {str(e)}")
            all_passed = False
    
    # Test invalid page (should 404)
    try:
        url = f"{BASE_URL}/page/nonexistent-blah"
        response = requests.get(url, timeout=10)
        
        if response.status_code == 404:
            print(f"✓ /page/nonexistent-blah → 404 (correct)")
        else:
            print(f"✗ /page/nonexistent-blah → {response.status_code} (expected 404)")
            all_passed = False
            
    except Exception as e:
        print(f"✗ /page/nonexistent-blah → Exception: {str(e)}")
        all_passed = False
    
    if all_passed:
        print_result("PASS", "All CMS pages accessible")
        return True
    else:
        print_result("FAIL", "Some CMS pages failed")
        return False

def test_6_support_ticket():
    """Test 6: Support ticket"""
    print_test(6, "Support Ticket")
    headers = {"x-admin-token": ADMIN_TOKEN, "Content-Type": "application/json"}
    
    try:
        # Create support ticket
        print("Creating support ticket...")
        ticket_payload = {
            "email": "qa@example.com",
            "subject": "QA",
            "message": "testing",
            "priority": "low"
        }
        response = requests.post(f"{BASE_URL}/api/support", json=ticket_payload, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code not in [200, 201]:
            print_result("FAIL", f"Expected 200/201, got {response.status_code}", response.text[:500])
            return False
        
        ticket_data = response.json()
        print(f"Response: {json.dumps(ticket_data, indent=2)}")
        
        if not ticket_data.get('ok'):
            print_result("FAIL", "Expected ok=true", ticket_data)
            return False
        
        ticket_id = ticket_data.get('ticket_id')
        if not ticket_id:
            print_result("FAIL", "No ticket_id returned", ticket_data)
            return False
        
        print(f"✓ Ticket created with ID: {ticket_id}")
        
        # Verify ticket in admin resource
        print("\nVerifying ticket in admin resource...")
        response = requests.get(f"{BASE_URL}/api/admin/resource/support_tickets", headers=headers, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        tickets = response.json().get('data', [])
        found = False
        for ticket in tickets:
            if ticket.get('email') == 'qa@example.com' and ticket.get('subject') == 'QA':
                found = True
                print(f"✓ Ticket found: {ticket.get('id')}")
                break
        
        if not found:
            print_result("FAIL", "Ticket not found in admin resource")
            return False
        
        print_result("PASS", f"Support ticket created and verified (ID: {ticket_id})")
        return True
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False

def test_7_coupon_validate_invalid():
    """Test 7: Coupon validate - invalid path"""
    print_test(7, "Coupon Validate - Invalid Code")
    
    try:
        payload = {
            "code": "NOTAREALCODE",
            "subtotal": 50000
        }
        response = requests.post(f"{BASE_URL}/api/coupons/validate", json=payload, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 404:
            print_result("FAIL", f"Expected 404, got {response.status_code}", response.text[:500])
            return False
        
        data = response.json()
        print(f"Response: {json.dumps(data, indent=2)}")
        
        if data.get('error') != 'Invalid or expired code':
            print_result("FAIL", f"Expected error='Invalid or expired code', got '{data.get('error')}'", data)
            return False
        
        print_result("PASS", "Invalid coupon correctly rejected with 404")
        return True
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False

def test_8_site_settings():
    """Test 8: Site settings"""
    print_test(8, "Site Settings")
    headers = {"x-admin-token": ADMIN_TOKEN, "Content-Type": "application/json"}
    
    try:
        # GET /api/site
        print("Step 1: GET /api/site...")
        response = requests.get(f"{BASE_URL}/api/site", timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        data = response.json()
        print(f"Response: {json.dumps(data, indent=2)[:500]}")
        
        if 'data' not in data:
            print_result("FAIL", "Expected 'data' field in response", data)
            return False
        
        print("✓ GET /api/site returned data object")
        
        # POST /api/site with test data
        print("\nStep 2: POST /api/site with test data...")
        update_payload = {
            "home_hero": {"title": "QA-Test"}
        }
        response = requests.post(f"{BASE_URL}/api/site", headers=headers, json=update_payload, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        result = response.json()
        print(f"Response: {json.dumps(result, indent=2)}")
        
        if not result.get('ok'):
            print_result("FAIL", "Expected ok=true", result)
            return False
        
        if result.get('updated') != 1:
            print_result("FAIL", f"Expected updated=1, got {result.get('updated')}", result)
            return False
        
        print("✓ POST /api/site succeeded")
        
        # GET /api/site again to verify
        print("\nStep 3: GET /api/site to verify changes...")
        response = requests.get(f"{BASE_URL}/api/site", timeout=10)
        data = response.json()
        
        home_hero = data.get('data', {}).get('home_hero')
        if not home_hero:
            print_result("FAIL", "home_hero not found in response", data)
            return False
        
        if isinstance(home_hero, str):
            import json as json_lib
            home_hero = json_lib.loads(home_hero)
        
        if home_hero.get('title') != 'QA-Test':
            print_result("FAIL", f"Expected home_hero.title='QA-Test', got '{home_hero.get('title')}'", data)
            return False
        
        print("✓ Changes verified: home_hero.title = 'QA-Test'")
        
        # Reset by posting empty object
        print("\nStep 4: Resetting home_hero...")
        response = requests.post(f"{BASE_URL}/api/site", headers=headers, json={"home_hero": {}}, timeout=10)
        print(f"Reset status: {response.status_code}")
        
        print_result("PASS", "Site settings GET/POST working correctly")
        return True
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False

def test_9_auth_guard():
    """Test 9: Auth guard"""
    print_test(9, "Auth Guard")
    
    endpoints = [
        ("GET", "/api/admin/orders"),
        ("PUT", "/api/admin/products?id=anything"),
        ("POST", "/api/site"),
        ("POST", "/api/admin/seed-cms")
    ]
    
    all_passed = True
    
    for method, path in endpoints:
        try:
            url = f"{BASE_URL}{path}"
            
            if method == "GET":
                response = requests.get(url, timeout=10)
            elif method == "PUT":
                response = requests.put(url, json={}, timeout=10)
            elif method == "POST":
                response = requests.post(url, json={}, timeout=10)
            
            if response.status_code == 403:
                print(f"✓ {method} {path} → 403 (correct)")
            else:
                print(f"✗ {method} {path} → {response.status_code} (expected 403)")
                all_passed = False
                
        except Exception as e:
            print(f"✗ {method} {path} → Exception: {str(e)}")
            all_passed = False
    
    if all_passed:
        print_result("PASS", "All admin endpoints correctly return 403 without token")
        return True
    else:
        print_result("FAIL", "Some endpoints did not return 403")
        return False

def test_10_reviews(product_id: str):
    """Test 10: Reviews"""
    print_test(10, "Reviews")
    
    if not product_id:
        print_result("FAIL", "No product ID provided from previous test")
        return False
    
    print(f"Using product ID: {product_id}")
    
    try:
        # Create review
        print("Step 1: Creating review...")
        review_payload = {
            "product_id": product_id,
            "rating": 5,
            "reviewer_name": "QA Bot",
            "body": "Nice"
        }
        response = requests.post(f"{BASE_URL}/api/reviews", json=review_payload, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code not in [200, 201]:
            print_result("FAIL", f"Expected 200/201, got {response.status_code}", response.text[:500])
            return False
        
        result = response.json()
        print(f"Response: {json.dumps(result, indent=2)}")
        
        if not result.get('ok'):
            print_result("FAIL", "Expected ok=true", result)
            return False
        
        print("✓ Review created")
        
        # GET reviews for product
        print(f"\nStep 2: GET /api/reviews?product_id={product_id}...")
        response = requests.get(f"{BASE_URL}/api/reviews?product_id={product_id}", timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code != 200:
            print_result("FAIL", f"Expected 200, got {response.status_code}", response.text[:500])
            return False
        
        reviews = response.json().get('data', [])
        print(f"Found {len(reviews)} approved reviews")
        
        # Check that our new review is NOT in the list (needs approval)
        for review in reviews:
            if review.get('reviewer_name') == 'QA Bot' and review.get('body') == 'Nice':
                print_result("FAIL", "New review appears in list without approval")
                return False
        
        print("✓ New review correctly NOT in list (requires admin approval)")
        print_result("PASS", "Reviews submission and approval workflow working correctly")
        return True
        
    except Exception as e:
        print_result("FAIL", f"Exception: {str(e)}")
        return False

def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("GLI GEMS BACKEND API TEST SUITE")
    print("Testing against: " + BASE_URL)
    print("="*80)
    
    results = {}
    product_id = None
    
    # Test 1: Health check
    results['test_1'] = test_1_health_check()
    
    # Test 2: Products list
    test_2_result, product_id = test_2_products_list()
    results['test_2'] = test_2_result
    
    # Test 3: Live/Offline toggle
    if product_id:
        results['test_3'] = test_3_live_offline_toggle(product_id)
    else:
        print_test(3, "Live/Offline Toggle")
        print_result("FAIL", "Skipped - no product ID from test 2")
        results['test_3'] = False
    
    # Test 4: Admin orders persistence
    results['test_4'] = test_4_admin_orders_persistence()
    
    # Test 5: CMS pages
    results['test_5'] = test_5_cms_pages()
    
    # Test 6: Support ticket
    results['test_6'] = test_6_support_ticket()
    
    # Test 7: Coupon validate
    results['test_7'] = test_7_coupon_validate_invalid()
    
    # Test 8: Site settings
    results['test_8'] = test_8_site_settings()
    
    # Test 9: Auth guard
    results['test_9'] = test_9_auth_guard()
    
    # Test 10: Reviews
    if product_id:
        results['test_10'] = test_10_reviews(product_id)
    else:
        print_test(10, "Reviews")
        print_result("FAIL", "Skipped - no product ID from test 2")
        results['test_10'] = False
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{test_name}: {status}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
        return 0
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())
