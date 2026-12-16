import subprocess
result = subprocess.run(['git', 'merge-base', '--is-ancestor', 'a1d24bd', 'main'], cwd=r"C:\Franco\!FABIO\DB-SE\Project\Fabio'\''s Branch\Base_de_Batos", capture_output=True, text=True)
print("Return code:", result.returncode)
print("stdout:", result.stdout)
print("stderr:", result.stderr)