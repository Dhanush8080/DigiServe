# Task 13: Perfect Number Checker
# Accept a number and determine whether it is a perfect number.

num = int(input("Enter number: "))

factor_sum = 0
print("Factors:", end=" ")
for i in range(1, num):
    if num % i == 0:
        print(i, end=" ")
        factor_sum += i
print()

print("Sum of factors:", factor_sum)
if factor_sum == num:
    print(num, "is a Perfect Number")
else:
    print(num, "is not a Perfect Number")
