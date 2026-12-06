# Task 5: Find the Largest Number
# Take N numbers and find the largest number without using max().

n = int(input("Enter N: "))
numbers = input("Enter numbers: ").split()

largest = int(numbers[0])
for value in numbers:
    num = int(value)
    if num > largest:
        largest = num

print("Largest number:", largest)
