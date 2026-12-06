# Task 23: Movie Ticket Price
# Take age and number of tickets. Below 12 -> Rs.100; 12-59 -> Rs.200;
# 60+ -> Rs.120. If tickets > 5, give an additional 10% discount.

age = int(input("Enter your age: "))
num_tickets = int(input("Enter number of tickets: "))

if age < 12:
    price_per_ticket = 100
elif age <= 59:
    price_per_ticket = 200
else:
    price_per_ticket = 120

total_price = price_per_ticket * num_tickets

if num_tickets > 5:
    total_price = total_price - (total_price * 10 / 100)

print("Total Price:", total_price)
