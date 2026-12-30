import os
import subprocess
import sys

def main():
    app_dir = os.path.dirname(os.path.abspath(__file__))
    exe_path = os.path.join(app_dir, "Smart_Shipping_Desktop.exe")
    if os.path.exists(exe_path):
        subprocess.Popen([exe_path], cwd=app_dir)
    else:
        html_path = os.path.join(app_dir, "Smart_Shipping_App_Win11.html")
        os.startfile(html_path)

if __name__ == "__main__":
    main()
