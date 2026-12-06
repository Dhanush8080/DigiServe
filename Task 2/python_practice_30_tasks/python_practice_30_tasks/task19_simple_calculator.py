# Task 19: Simple Calculator
# Take two numbers and an operator (+, -, *, /, %).
# Use if-elif-else to perform the selected operation.

num1 = float(input("Enter first number: "))
num2 = float(input("Enter second number: "))
operator = input("Enter an operator (+, -, *, /, %): ")

if operator == "+":
    print("Result:", num1 + num2)
elif operator == "-":
    print("Result:", num1 - num2)
elif operator == "*":
    print("Result:", num1 * num2)
elif operator == "/":
    print("Result:", num1 / num2)
elif operator == "%":
    print("Result:", num1 % num2)
else:
    print("Invalid Operator")
