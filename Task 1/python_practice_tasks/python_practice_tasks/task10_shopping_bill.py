# Task 10: Shopping Bill
# Take price and quantity of 3 products. Calculate total cost of each and grand total.

price1 = float(input("Enter price of Product 1: "))
qty1 = float(input("Enter quantity of Product 1: "))

price2 = float(input("Enter price of Product 2: "))
qty2 = float(input("Enter quantity of Product 2: "))

price3 = float(input("Enter price of Product 3: "))
qty3 = float(input("Enter quantity of Product 3: "))

cost1 = price1 * qty1
cost2 = price2 * qty2
cost3 = price3 * qty3
grand_total = cost1 + cost2 + cost3

print("Cost of Product 1:", cost1)
print("Cost of Product 2:", cost2)
print("Cost of Product 3:", cost3)
print("Grand Total:", grand_total)
