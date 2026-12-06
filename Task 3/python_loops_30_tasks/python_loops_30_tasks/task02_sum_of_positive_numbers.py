# Task 2: Sum of Positive Numbers
# Take N numbers and calculate the sum of only the positive numbers.

n = int(input("Enter N: "))
numbers = input("Enter numbers: ").split()

positive_sum = 0

for value in numbers:
    num = int(value)
    if num > 0:
        positive_sum += num

print("Sum of positive numbers:", positive_sum)
