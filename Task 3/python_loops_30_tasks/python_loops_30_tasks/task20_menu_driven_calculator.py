# Task 20: Menu-Driven Calculator
# Create a calculator that repeatedly performs operations until the user
# selects Exit.

num1 = float(input("Enter first number: "))
num2 = float(input("Enter second number: "))

choice = 0
while choice != 5:
    print("1. Addition")
    print("2. Subtraction")
    print("3. Multiplication")
    print("4. Division")
    print("5. Exit")
    choice = int(input("Enter choice: "))

    if choice == 1:
        print("Result:", num1 + num2)
    elif choice == 2:
        print("Result:", num1 - num2)
    elif choice == 3:
        print("Result:", num1 * num2)
    elif choice == 4:
        print("Result:", num1 / num2)
    elif choice == 5:
        print("Exiting Calculator")
    else:
        print("Invalid choice")
