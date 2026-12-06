# Task 5: Greater of Two Numbers
# Take two numbers and display the greater number.
# If both are equal, display "Both are Equal".

num1 = float(input("Enter first number: "))
num2 = float(input("Enter second number: "))

if num1 > num2:
    print("Greater number is:", num1)
elif num2 > num1:
    print("Greater number is:", num2)
else:
    print("Both are Equal")
