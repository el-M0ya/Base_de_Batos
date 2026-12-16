import subprocess
result = subprocess.run(['git', 'log', '--oneline', '-S', 'AdjustmentWorkflowError', '--', 'backend/'], cwd=r"C:\Franco\!FABIO\DB-SE\Project\Fabio's Branch\Base_de_Batos", capture_output=True, text=True)
print(result.stdout)
print(result.stderr)