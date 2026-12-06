# Task 29: Parking Management System
# Process multiple vehicles. Calculate parking fees based on vehicle type
# and parking duration.

n = int(input("Enter number of vehicles: "))

total_collection = 0

i = 1
while i <= n:
    print("Vehicle", i)
    vehicle_type = input("Type: ")
    hours = float(input("Hours: "))

    if vehicle_type == "Bike":
        rate_per_hour = 20
    elif vehicle_type == "Car":
        rate_per_hour = 50
    elif vehicle_type == "Truck":
        rate_per_hour = 90
    else:
        rate_per_hour = 30

    fee = rate_per_hour * hours
    print("Vehicle", i, "fee: Rs.", fee)

    total_collection += fee
    i += 1

print("Total parking collection: Rs.", total_collection)
