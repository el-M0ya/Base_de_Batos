import sys
sys.path.insert(0, r"C:\Franco\!FABIO\DB-SE\Project\Fabio's Branch\Base_de_Batos\backend")

try:
    from tests.integration.application.test_user_names_api import UserNamesApiTests
    print("import ok")
except Exception as e:
    print(f"import error: {e}")
    import traceback
    traceback.print_exc()