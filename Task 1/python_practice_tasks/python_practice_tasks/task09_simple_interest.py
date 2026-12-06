# Task 9: Simple Interest
# Take Principal, Rate, Time. Calculate Simple Interest and Total Amount.
# Formula: SI = (P * R * T) / 100 , Amount = P + SI

principal = float(input("Enter Principal amount: "))
rate = float(input("Enter Rate of Interest: "))
time = float(input("Enter Time (in years): "))

si = (principal * rate * time) / 100
amount = principal + si

print("Simple Interest:", si)
print("Total Amount:", amount)
