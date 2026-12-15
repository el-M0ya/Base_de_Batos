#!/usr/bin/env python3
"""GitHub Pages Verification Script (E10-06).

Verifies that the static demo is correctly deployed to GitHub Pages.
"""

import sys
import requests
import time
from bs4 import BeautifulSoup


def check_pages_deployment():
    """Check GitHub Pages deployment."""
    url = "https://el-M0ya.github.io/Base_de_Batos/"
    print(f"🌐 Checking GitHub Pages: {url}")
    
    try:
        resp = requests.get(url, timeout=30)
        print(f"  Status: {resp.status_code}")
        
        if resp.status_code != 200:
            return False, f"Expected 200, got {resp.status_code}"
        
        # Check for demo disclaimer
        if "Datos simulados" in resp.text or "Demo estática" in resp.text or "simulated" in resp.text.lower():
            print("  ✅ Demo disclaimer present")
        else:
            print("  ⚠️  Demo disclaimer not found")
        
        # Check for key UI elements
        soup = BeautifulSoup(resp.text, 'html.parser')
        
        # Check for login form
        login_form = soup.find('form') or soup.find('input', {'type': 'email'})
        if login_form:
            print("  ✅ Login form present")
        else:
            print("  ⚠️  Login form not found")
        
        # Check for React app root
        root = soup.find(id='root')
        if root:
            print("  ✅ React root element present")
        else:
            print("  ⚠️  React root element not found")
        
        # Check for demo data indicators
        demo_indicators = [
            'admin@ejemplo.com',
            'carlos.ruiz@ejemplo.com',
            'cliente100@ejemplo.com',
            'Gimnasio Central',
            'Fuerza Básica'
        ]
        found = sum(1 for indicator in demo_indicators if indicator in resp.text)
        print(f"  ✅ Demo data indicators found: {found}/{len(demo_indicators)}")
        
        # Check for static assets
        scripts = soup.find_all('script', src=True)
        css = soup.find_all('link', rel='stylesheet')
        print(f"  📦 Static assets: {len(scripts)} scripts, {len(css)} stylesheets")
        
        # Check for console errors (can't check from static HTML, but check for error patterns)
        if 'error' in resp.text.lower() and 'console' in resp.text.lower():
            print("  ⚠️  Possible error references in HTML")
        
        return True, "GitHub Pages verification passed"
        
    except requests.exceptions.Timeout:
        return False, "Timeout connecting to GitHub Pages"
    except requests.exceptions.ConnectionError:
        return False, "Cannot connect to GitHub Pages"
    except Exception as e:
        return False, f"Error: {e}"


def check_build_artifacts():
    """Check if frontend build artifacts exist locally."""
    import os
    dist_path = "frontend/dist"
    if os.path.exists(dist_path):
        print(f"  ✅ Build directory exists: {dist_path}")
        # Check key files
        for f in ['index.html', 'assets']:
            path = os.path.join(dist_path, f)
            if os.path.exists(path):
                print(f"  ✅ {f} exists")
            else:
                print(f"  ⚠️  {path} missing")
        return True, "Build artifacts present"
    else:
        return False, f"Build directory not found: {dist_path}"


def main():
    print("=" * 60)
    print("GitHub Pages Verification (E10-06)")
    print("=" * 60)
    
    # Check local build artifacts first
    print("\n1. Checking local build artifacts...")
    ok, msg = check_build_artifacts()
    print(f"   {msg}")
    
    # Check live deployment
    print("\n2. Checking live GitHub Pages deployment...")
    ok, msg = check_pages_deployment()
    print(f"   {msg}")
    
    print("\n" + "=" * 60)
    if ok:
        print("✅ GitHub Pages verification PASSED")
        return 0
    else:
        print("❌ GitHub Pages verification FAILED")
        return 1


if __name__ == "__main__":
    sys.exit(main())