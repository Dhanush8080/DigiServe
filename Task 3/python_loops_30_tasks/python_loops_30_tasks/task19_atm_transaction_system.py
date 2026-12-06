# Task 19: ATM Transaction System
# Start with a fixed balance. Allow the user to repeatedly deposit or
# withdraw money until Exit is selected.

balance = float(input("Initial balance: "))

choice = 0
while choice != 4:
    print("1. Deposit")
    print("2. Withdraw")
    print("3. Balance")
    print("4. Exit")
    choice = int(input("Enter choice: "))

    if choice == 1:
        amount = float(input("Enter amount: "))
        balance += amount
        print("Deposit successful")
    elif choice == 2:
        amount = float(input("Enter amount: "))
        if amount <= balance:
            balance -= amount
            print("Withdrawal successful")
        else:
            print("Insufficient balance")
    elif choice == 3:
        print("Current balance:", balance)
    elif choice == 4:
        print("Thank you for banking with us")
    else:
        print("Invalid choice")
