import subprocess
result = subprocess.run(['git', 'show', 'a1d24bd', '--', 'backend/app/application/exceptions.py'], cwd=r"C:\Franco\!FABIO\DB-SE\Project\Fabio's Branch\Base_de_Batos", capture_output=True, text=True)
print(result.stdout)
print(result.stderr)