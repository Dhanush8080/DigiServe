# Task 10: Even Results in Multiplication Table
# Print the multiplication table from 1 to 20, but display only even results.

num = int(input("Enter number: "))

i = 1
while i <= 20:
    result = num * i
    if result % 2 == 0:
        print(num, "x", i, "=", result)
    i += 1
