# Task 15: Second Largest Number
# Take N numbers and find the second-largest number without using sort() or max().

n = int(input("Enter N: "))
numbers = input("Enter numbers: ").split()

largest = int(numbers[0])
second_largest = int(numbers[0])

for value in numbers:
    num = int(value)
    if num > largest:
        second_largest = largest
        largest = num
    elif num > second_largest and num != largest:
        second_largest = num

print("Largest number:", largest)
print("Second largest number:", second_largest)
