# Task 18: Discount Calculator
# Take purchase amount. 5000+ -> 20%, 3000-4999 -> 10%,
# 1000-2999 -> 5%, below 1000 -> 0%. Calculate discount and final amount.

amount = float(input("Enter purchase amount: "))

if amount >= 5000:
    discount_rate = 20
elif amount >= 3000:
    discount_rate = 10
elif amount >= 1000:
    discount_rate = 5
else:
    discount_rate = 0

discount = (amount * discount_rate) / 100
final_amount = amount - discount

print("Discount Rate:", discount_rate, "%")
print("Discount Amount:", discount)
print("Final Amount:", final_amount)
