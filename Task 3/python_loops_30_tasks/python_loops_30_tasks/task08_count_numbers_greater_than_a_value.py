# Task 8: Count Numbers Greater Than a Value
# Take N numbers and another value X. Count numbers greater than X.

n = int(input("Enter N: "))
numbers = input("Enter numbers: ").split()
x = int(input("Enter X: "))

count = 0
for value in numbers:
    num = int(value)
    if num > x:
        count += 1

print("Numbers greater than", x, ":", count)
