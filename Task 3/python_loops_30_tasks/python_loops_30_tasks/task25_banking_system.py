# Task 25: Banking System
# Create a menu-driven banking system with deposit, withdrawal, balance
# enquiry, and exit. Handle insufficient balance and invalid amounts.

balance = float(input("Initial balance: Rs."))

choice = 0
while choice != 4:
    print("1. Deposit")
    print("2. Withdraw")
    print("3. Balance")
    print("4. Exit")
    choice = int(input("Enter choice: "))

    if choice == 1:
        amount = float(input("Enter amount: Rs."))
        if amount > 0:
            balance += amount
            print("Deposit successful")
        else:
            print("Invalid amount")
    elif choice == 2:
        amount = float(input("Enter amount: Rs."))
        if amount <= 0:
            print("Invalid amount")
        elif amount > balance:
            print("Insufficient balance.")
            print("Available balance: Rs.", balance)
        else:
            balance -= amount
            print("Withdrawal successful")
    elif choice == 3:
        print("Current balance: Rs.", balance)
    elif choice == 4:
        print("Thank you for banking with us")
    else:
        print("Invalid choice")
