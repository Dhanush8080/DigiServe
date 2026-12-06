# Task 24: Shopping Cart System
# Allow the user to enter multiple product prices until 0.
# Apply discounts based on the total amount.

total_amount = 0

price = float(input("Enter product price: "))
while price != 0:
    total_amount += price
    price = float(input("Enter product price: "))

if total_amount >= 5000:
    discount_rate = 10
elif total_amount >= 3000:
    discount_rate = 5
else:
    discount_rate = 0

discount_amount = (total_amount * discount_rate) / 100
final_amount = total_amount - discount_amount

print("Total amount: Rs.", total_amount)
print("Discount:", discount_rate, "%")
print("Discount amount: Rs.", discount_amount)
print("Final amount: Rs.", final_amount)
