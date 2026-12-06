# Task 7: Sum of Even Numbers
# Calculate the sum of all even numbers from 1 to N.

n = int(input("Enter N: "))

even_sum = 0
for num in range(1, n + 1):
    if num % 2 == 0:
        even_sum += num

print("Sum of even numbers:", even_sum)
