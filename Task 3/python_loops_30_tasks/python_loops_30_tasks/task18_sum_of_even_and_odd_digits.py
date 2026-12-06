# Task 18: Sum of Even and Odd Digits
# Accept a number and calculate separately the sum of even and odd digits.

num = int(input("Enter number: "))

temp = num
even_sum = 0
odd_sum = 0

while temp > 0:
    digit = temp % 10
    if digit % 2 == 0:
        even_sum += digit
    else:
        odd_sum += digit
    temp = temp // 10

print("Sum of even digits:", even_sum)
print("Sum of odd digits:", odd_sum)
