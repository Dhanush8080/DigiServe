# Task 5: Rectangle Calculator
# Take length and breadth of a rectangle. Calculate Area and Perimeter.

length = float(input("Enter length of rectangle: "))
breadth = float(input("Enter breadth of rectangle: "))

area = length * breadth
perimeter = 2 * (length + breadth)

print("Area:", area)
print("Perimeter:", perimeter)
