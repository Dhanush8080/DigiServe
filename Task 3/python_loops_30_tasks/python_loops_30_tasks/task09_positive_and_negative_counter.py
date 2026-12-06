# Task 9: Positive and Negative Counter
# Continuously accept numbers until the user enters 0.
# Count positive and negative numbers.

positive_count = 0
negative_count = 0

num = int(input("Enter number: "))
while num != 0:
    if num > 0:
        positive_count += 1
    else:
        negative_count += 1
    num = int(input("Enter number: "))

print("Positive numbers:", positive_count)
print("Negative numbers:", negative_count)
