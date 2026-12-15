#!/usr/bin/env python3
"""Installation Verification Script (E10-06).

Verifies that the system can be installed from scratch following the README.
Run this script on a clean machine/VM to verify the installation process.
"""

import subprocess
import sys
import time
import os
import requests
from pathlib import Path


def run_cmd(cmd, cwd=None, timeout=120, check=True):
    """Run a command and return (success, stdout, stderr)."""
    try:
        result = subprocess.run(
            cmd, shell=True, cwd=cwd, capture_output=True, text=True, timeout=timeout
        )
        return result.returncode == 0, result.stdout, result.stderr
    except subprocess.TimeoutExpired:
        return False, "", f"Command timed out after {timeout}s"
    except Exception as e:
        return False, "", str(e)


def check_docker():
    """Check if Docker is available and running."""
    print("🔍 Checking Docker...")
    ok, out, err = run_cmd("docker version")
    if not ok:
        return False, "Docker not installed or not in PATH"
    ok, out, err = run_cmd("docker compose version")
    if not ok:
        return False, "Docker Compose not available"
    ok, out, err = run_cmd("docker info")
    if not ok:
        return False, "Docker daemon not running"
    print("  ✅ Docker and Docker Compose available")
    return True, "OK"


def check_ports():
    """Check if required ports are available."""
    print("🔍 Checking ports...")
    import socket
    ports = [5432, 6379, 8000, 5173]
    for port in ports:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(1)
        result = sock.connect_ex(('localhost', port))
        sock.close()
        if result == 0:
            print(f"  ⚠️  Port {port} already in use")
        else:
            print(f"  ✅ Port {port} available")
    return True, "OK"


def start_infrastructure():
    """Start Docker Compose services."""
    print("🚀 Starting infrastructure (PostgreSQL + Redis)...")
    ok, out, err = run_cmd("docker compose up -d --wait", timeout=180)
    if not ok:
        return False, f"Failed to start infrastructure: {err}"
    print("  ✅ Infrastructure started")
    return True, "OK"


def wait_for_postgres(max_wait=60):
    """Wait for PostgreSQL to be ready."""
    print("⏳ Waiting for PostgreSQL...")
    for i in range(max_wait):
        ok, out, err = run_cmd(
            "docker exec basedebatos-postgres pg_isready -U basedebatos -d basedebatos_test"
        )
        if ok:
            print("  ✅ PostgreSQL ready")
            return True, "OK"
        time.sleep(1)
    return False, "PostgreSQL did not become ready in time"


def setup_backend():
    """Set up backend virtual environment and dependencies."""
    print("🐍 Setting up backend...")
    backend_dir = Path("backend")
    
    # Create venv
    ok, out, err = run_cmd("python -m venv .venv", cwd=backend_dir)
    if not ok:
        return False, f"Failed to create venv: {err}"
    
    # Install dependencies
    pip_cmd = ".venv\\Scripts\\pip" if os.name == 'nt' else ".venv/bin/pip"
    ok, out, err = run_cmd(f"{pip_cmd} install --no-cache-dir -r requirements.txt", cwd=backend_dir, timeout=300)
    if not ok:
        return False, f"Failed to install dependencies: {err}"
    
    print("  ✅ Backend dependencies installed")
    return True, "OK"


def load_test_data():
    """Load the official test dataset."""
    print("📊 Loading official test dataset...")
    ok, out, err = run_cmd(
        "python scripts/load_test_data.py --reset",
        cwd="backend",
        timeout=120
    )
    if not ok:
        return False, f"Failed to load test data: {err}"
    print("  ✅ Official test dataset loaded")
    return True, "OK"


def start_backend():
    """Start the FastAPI backend server."""
    print("🚀 Starting backend server...")
    # Start in background
    proc = subprocess.Popen(
        "python -m uvicorn app.main:app --host 0.0.0.0 --port 8000",
        shell=True,
        cwd="backend",
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        env={**os.environ, "PYTHONPATH": "backend;."}
    )
    # Wait for server to start
    time.sleep(5)
    # Check health
    try:
        resp = requests.get("http://localhost:8000/health", timeout=5)
        if resp.status_code == 200:
            print("  ✅ Backend server running")
            return True, proc
    except Exception as e:
        proc.terminate()
        return False, f"Backend failed to start: {e}"
    return False, "Backend health check failed"


def verify_api_endpoints():
    """Verify key API endpoints work."""
    print("🔍 Verifying API endpoints...")
    endpoints = [
        ("GET", "/health", 200),
        ("GET", "/docs", 200),
        ("GET", "/openapi.json", 200),
    ]
    for method, path, expected in endpoints:
        try:
            resp = requests.request(method, f"http://localhost:8000{path}", timeout=5)
            if resp.status_code == expected:
                print(f"  ✅ {method} {path}")
            else:
                print(f"  ❌ {method} {path} - got {resp.status_code}")
                return False, f"{method} {path} returned {resp.status_code}"
        except Exception as e:
            return False, f"{method} {path} failed: {e}"
    return True, "OK"


def verify_frontend():
    """Verify frontend can be built."""
    print("🌐 Verifying frontend build...")
    ok, out, err = run_cmd("npm run build -- --mode mock", cwd="frontend", timeout=180)
    if not ok:
        return False, f"Frontend build failed: {err}"
    print("  ✅ Frontend builds successfully")
    return True, "OK"


def verify_github_pages():
    """Check if GitHub Pages deployment exists."""
    print("🌐 Checking GitHub Pages deployment...")
    try:
        resp = requests.get("https://el-M0ya.github.io/Base_de_Batos/", timeout=10)
        if resp.status_code == 200:
            if "Datos simulados" in resp.text or "Demo estática" in resp.text:
                print("  ✅ GitHub Pages deployed with demo disclaimer")
                return True, "OK"
            else:
                print("  ⚠️  GitHub Pages deployed but missing demo disclaimer")
                return True, "Warning: missing demo disclaimer"
        else:
            print(f"  ❌ GitHub Pages returned {resp.status_code}")
            return False, f"GitHub Pages returned {resp.status_code}"
    except Exception as e:
        return False, f"GitHub Pages check failed: {e}"


def run_tests():
    """Run test suites."""
    print("🧪 Running test suites...")
    
    # Backend unit tests
    ok, out, err = run_cmd(
        "python -m pytest tests/unit -v --tb=short",
        cwd="backend",
        timeout=180
    )
    if ok:
        print("  ✅ Backend unit tests passed")
    else:
        print(f"  ❌ Backend unit tests failed: {err}")
        return False, "Unit tests failed"
    
    # Backend integration tests (if DB available)
    ok, out, err = run_cmd(
        "python -m pytest tests/integration -v --tb=short",
        cwd="backend",
        timeout=180
    )
    if ok:
        print("  ✅ Backend integration tests passed")
    else:
        print(f"  ⚠️  Integration tests: {err[:200]}")
    
    # Backend acceptance tests
    ok, out, err = run_cmd(
        "python -m pytest tests/acceptance -v --tb=short",
        cwd="backend",
        timeout=180
    )
    if ok:
        print("  ✅ Backend acceptance tests passed")
    else:
        print(f"  ❌ Acceptance tests failed: {err}")
        return False, "Acceptance tests failed"
    
    # Frontend tests
    ok, out, err = run_cmd("npm run test", cwd="frontend", timeout=180)
    if ok:
        print("  ✅ Frontend tests passed")
    else:
        print(f"  ❌ Frontend tests failed: {err}")
        return False, "Frontend tests failed"
    
    # Frontend typecheck
    ok, out, err = run_cmd("npm run typecheck", cwd="frontend", timeout=120)
    if ok:
        print("  ✅ Frontend typecheck passed")
    else:
        print(f"  ❌ Frontend typecheck failed: {err}")
        return False, "Typecheck failed"
    
    # Frontend lint
    ok, out, err = run_cmd("npm run lint", cwd="frontend", timeout=60)
    if ok:
        print("  ✅ Frontend lint passed")
    else:
        print(f"  ❌ Frontend lint failed: {err}")
        return False, "Lint failed"
    
    return True, "OK"


def cleanup(backend_proc=None):
    """Clean up processes."""
    if backend_proc:
        backend_proc.terminate()
        backend_proc.wait(timeout=5)
    run_cmd("docker compose down -v", timeout=60)


def main():
    """Main verification routine."""
    print("=" * 60)
    print("Base de Batos - Installation Verification (E10-06)")
    print("=" * 60)
    
    backend_proc = None
    all_ok = True
    results = {}
    
    try:
        # Pre-checks
        results["docker"] = check_docker()
        if not results["docker"][0]:
            all_ok = False
        
        results["ports"] = check_ports()
        
        # Infrastructure
        if all_ok:
            results["infra"] = start_infrastructure()
            if not results["infra"][0]:
                all_ok = False
        
        if all_ok:
            results["postgres"] = wait_for_postgres()
            if not results["postgres"][0]:
                all_ok = False
        
        # Backend setup
        if all_ok:
            results["backend_setup"] = setup_backend()
            if not results["backend_setup"][0]:
                all_ok = False
        
        if all_ok:
            results["load_data"] = load_test_data()
            if not results["load_data"][0]:
                all_ok = False
        
        # Start backend
        if all_ok:
            success, proc = start_backend()
            results["backend_start"] = (success, "OK" if success else "Failed")
            if success:
                backend_proc = proc
            else:
                all_ok = False
        
        # Verify API
        if all_ok:
            results["api"] = verify_api_endpoints()
            if not results["api"][0]:
                all_ok = False
        
        # Verify frontend build
        if all_ok:
            results["frontend_build"] = verify_frontend()
            if not results["frontend_build"][0]:
                all_ok = False
        
        # Verify GitHub Pages
        if all_ok:
            results["github_pages"] = verify_github_pages()
            if not results["github_pages"][0]:
                all_ok = False
        
        # Run tests
        if all_ok:
            results["tests"] = run_tests()
            if not results["tests"][0]:
                all_ok = False
        
    finally:
        cleanup(backend_proc)
    
    # Summary
    print("\n" + "=" * 60)
    print("VERIFICATION SUMMARY")
    print("=" * 60)
    for check, (ok, msg) in results.items():
        status = "✅ PASS" if ok else "❌ FAIL"
        print(f"  {status}  {check}: {msg}")
    
    print("=" * 60)
    if all_ok:
        print("🎉 ALL CHECKS PASSED - Installation verified successfully!")
        return 0
    else:
        print("❌ SOME CHECKS FAILED - Review output above")
        return 1


if __name__ == "__main__":
    sys.exit(main())