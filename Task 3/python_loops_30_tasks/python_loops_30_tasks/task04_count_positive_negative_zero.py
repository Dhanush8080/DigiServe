# Task 4: Count Positive, Negative and Zero
# Take N numbers and count positive, negative, and zero values.

n = int(input("Enter N: "))
numbers = input("Enter numbers: ").split()

positive_count = 0
negative_count = 0
zero_count = 0

for value in numbers:
    num = int(value)
    if num > 0:
        positive_count += 1
    elif num < 0:
        negative_count += 1
    else:
        zero_count += 1

print("Positive numbers:", positive_count)
print("Negative numbers:", negative_count)
print("Zeros:", zero_count)
