# Task 28: Online Shopping Delivery
# Take purchase amount, premium membership, and delivery location.
# Purchase >= Rs.1000 or premium membership -> free delivery;
# otherwise local -> Rs.50, outside -> Rs.100.

purchase_amount = float(input("Enter purchase amount: "))
premium_input = input("Are you a premium member? (True/False): ")
is_premium = premium_input == "True"
location = input("Enter delivery location (local/outside): ")

if purchase_amount >= 1000 or is_premium == True:
    delivery_charge = 0
elif location == "local":
    delivery_charge = 50
else:
    delivery_charge = 100

final_amount = purchase_amount + delivery_charge

print("Delivery Charge:", delivery_charge)
print("Final Amount:", final_amount)
