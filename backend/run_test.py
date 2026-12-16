import sys
sys.path.insert(0, r"C:\Franco\!FABIO\DB-SE\Project\Fabio's Branch\Base_de_Batos\backend")

from tests.integration.application.test_user_names_api import UserNamesApiTests
import unittest

suite = unittest.TestLoader().loadTestsFromTestCase(UserNamesApiTests)
runner = unittest.TextTestRunner(verbosity=2)
result = runner.run(suite)

print('Tests run:', result.testsRun)
print('Failures:', len(result.failures))
print('Errors:', len(result.errors))
if result.failures:
    for test, trace in result.failures:
        print(f"FAIL: {test}")
        print(trace)
if result.errors:
    for test, trace in result.errors:
        print(f"ERROR: {test}")
        print(trace)