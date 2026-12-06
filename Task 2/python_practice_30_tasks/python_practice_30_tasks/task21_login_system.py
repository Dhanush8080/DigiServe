# Task 21: Login System
# Take username and password. First check the username.
# If correct, check the password. Use nested if.

correct_username = "Dhanush"
correct_password = "python123"

username = input("Enter username: ")

if username == correct_username:
    password = input("Enter password: ")
    if password == correct_password:
        print("Login Successful")
    else:
        print("Incorrect Password")
else:
    print("Incorrect Username")
