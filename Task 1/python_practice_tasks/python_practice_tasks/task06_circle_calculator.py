# Task 6: Circle Calculator
# Take the radius of a circle and calculate Diameter, Area and Circumference.
# Use 3.14 as pi.

radius = float(input("Enter radius of circle: "))
pi = 3.14

diameter = 2 * radius
area = pi * radius ** 2
circumference = 2 * pi * radius

print("Diameter:", diameter)
print("Area:", area)
print("Circumference:", circumference)
