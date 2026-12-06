# Task 28: Number Statistics System
# Continuously accept numbers until -1. Calculate count, sum, average,
# largest, smallest, even count, odd count, positive count, and negative
# count. Do not use min(), max(), or sum().

count = 0
total_sum = 0
largest = 0
smallest = 0
even_count = 0
odd_count = 0
positive_count = 0
negative_count = 0
is_first_number = True

num = int(input("Enter number: "))
while num != -1:
    count += 1
    total_sum += num

    if is_first_number:
        largest = num
        smallest = num
        is_first_number = False
    else:
        if num > largest:
            largest = num
        if num < smallest:
            smallest = num

    if num % 2 == 0:
        even_count += 1
    else:
        odd_count += 1

    if num > 0:
        positive_count += 1
    elif num < 0:
        negative_count += 1

    num = int(input("Enter number: "))

average = total_sum / count

print("Total numbers:", count)
print("Sum:", total_sum)
print("Average:", average)
print("Largest:", largest)
print("Smallest:", smallest)
print("Even numbers:", even_count)
print("Odd numbers:", odd_count)
print("Positive numbers:", positive_count)
print("Negative numbers:", negative_count)
