# Task 26: Restaurant Billing
# Take food bill amount and customer type (regular/member).
# Bill >= Rs.5000 -> 20%; Bill >= Rs.2500 -> 10%; otherwise 0%.
# Members get an additional 5% discount.

bill_amount = float(input("Enter food bill amount: "))
customer_type = input("Enter customer type (regular/member): ")

if bill_amount >= 5000:
    discount_rate = 20
elif bill_amount >= 2500:
    discount_rate = 10
else:
    discount_rate = 0

if customer_type == "member":
    discount_rate = discount_rate + 5

discount = (bill_amount * discount_rate) / 100
final_bill = bill_amount - discount

print("Discount Rate:", discount_rate, "%")
print("Final Bill:", final_bill)
