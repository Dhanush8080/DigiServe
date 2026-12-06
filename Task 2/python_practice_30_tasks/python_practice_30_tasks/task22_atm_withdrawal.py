# Task 22: ATM Withdrawal
# Take account balance and withdrawal amount. Check whether the amount
# is positive and then whether sufficient balance is available.

balance = float(input("Enter your account balance: "))
withdrawal_amount = float(input("Enter withdrawal amount: "))

if withdrawal_amount > 0:
    if withdrawal_amount <= balance:
        remaining_balance = balance - withdrawal_amount
        print("Withdrawal Successful")
        print("Remaining Balance:", remaining_balance)
    else:
        print("Insufficient Balance")
else:
    print("Enter a valid withdrawal amount")
