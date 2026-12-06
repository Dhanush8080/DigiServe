# Task 17: Logical OR
# Take Purchase amount and Premium membership status.
# Check Purchase amount >= 1000 OR Premium Member = True.

purchase_amount = float(input("Enter purchase amount: "))
is_premium_member_input = input("Are you a premium member? (True/False): ")
is_premium_member = is_premium_member_input == "True"

result = purchase_amount >= 1000 or is_premium_member == True
print("Eligible for discount (Purchase>=1000 OR Premium Member):", result)
