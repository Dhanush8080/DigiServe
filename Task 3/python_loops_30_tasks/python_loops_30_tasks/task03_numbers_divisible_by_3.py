# Task 3: Numbers Divisible by 3
# Accept a range and print all numbers divisible by 3.

start = int(input("Enter starting number: "))
end = int(input("Enter ending number: "))

print("Numbers divisible by 3:")
for num in range(start, end + 1):
    if num % 3 == 0:
        print(num, end=" ")
print()
