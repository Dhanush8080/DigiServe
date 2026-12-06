5# Task 6: Multiples of 3 and 5
# Print numbers from 1 to N that are divisible by both 3 and 5.

n = int(input("Enter N: "))

print("Numbers divisible by both 3 and 5:")
for num in range(1, n + 1):
    if num % 3 == 0 and num % 5 == 0:
        print(num, end=" ")
print()
